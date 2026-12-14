package main

import (
	"bytes"
	"crypto/rand"
	"crypto/sha256"
	_ "embed"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"sync/atomic"
	"time"
	"unicode/utf8"
)

//go:embed studio.html
var studio []byte

const limit = 16 << 20

type session struct {
	mu                sync.Mutex
	token, host, path string
	content           []byte
	last              atomic.Int64
}

func newSession(host, path string) (*session, error) {
	b := make([]byte, 32)
	if _, err := rand.Read(b); err != nil {
		return nil, err
	}
	s := &session{host: host, token: hex.EncodeToString(b)}
	s.last.Store(time.Now().Unix())
	if path != "" {
		if !strings.EqualFold(filepath.Ext(path), ".navo") {
			return nil, errors.New("Choose a .navo file to open.")
		}
		p, err := filepath.Abs(path)
		if err != nil {
			return nil, err
		}
		info, err := os.Lstat(p)
		if err != nil {
			return nil, err
		}
		if !info.Mode().IsRegular() || info.Size() > limit {
			return nil, errors.New("Open a regular .navo file under 16 MiB.")
		}
		content, err := os.ReadFile(p)
		if err != nil {
			return nil, err
		}
		if !utf8.Valid(content) {
			return nil, errors.New("This file is not UTF-8.")
		}
		s.content = content
		s.path = p
	}
	return s, nil
}
func digest(data []byte) string { return fmt.Sprintf("%x", sha256.Sum256(data)) }

func (s *session) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Cache-Control", "no-store")
	w.Header().Set("X-Frame-Options", "DENY")
	w.Header().Set("X-Content-Type-Options", "nosniff")
	w.Header().Set("Referrer-Policy", "no-referrer")
	if r.Host != s.host {
		http.Error(w, "Invalid host", 403)
		return
	}
	if r.URL.Path == "/" && r.Method == "GET" {
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		w.Write(studio)
		return
	}
	if r.Header.Get("X-Navo") != s.token || (r.Header.Get("Origin") != "" && r.Header.Get("Origin") != "http://"+s.host) {
		http.Error(w, "Not available", 403)
		return
	}
	s.last.Store(time.Now().Unix())
	if r.URL.Path == "/ping" && r.Method == "GET" {
		w.WriteHeader(204)
		return
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	if r.URL.Path == "/file" && r.Method == "GET" {
		w.Header().Set("Content-Type", "application/json")
		name := ""
		if s.path != "" {
			name = filepath.Base(s.path)
		}
		json.NewEncoder(w).Encode(map[string]string{"name": name, "text": string(s.content), "rev": digest(s.content)})
		return
	}
	if r.URL.Path != "/save" || r.Method != "POST" || s.path == "" {
		http.NotFound(w, r)
		return
	}
	data, err := io.ReadAll(http.MaxBytesReader(w, r.Body, limit))
	if err != nil || !utf8.Valid(data) {
		http.Error(w, "File exceeds 16 MiB or is not valid UTF-8.", 413)
		return
	}
	info, err := os.Lstat(s.path)
	if err != nil || !info.Mode().IsRegular() || info.Size() > limit {
		http.Error(w, "The original file changed. Save a copy.", 409)
		return
	}
	current, err := os.ReadFile(s.path)
	if err != nil || !bytes.Equal(current, s.content) || r.Header.Get("X-Revision") != digest(current) {
		http.Error(w, "The original file changed. Save a copy.", 409)
		return
	}
	if err := replace(s.path, data, info.Mode().Perm()); err != nil {
		http.Error(w, "Could not replace file. Use Save as.", 500)
		return
	}
	s.content = data
	fmt.Fprint(w, digest(data))
}
func replace(path string, data []byte, mode os.FileMode) error {
	f, err := os.CreateTemp(filepath.Dir(path), ".navo-save-*")
	if err != nil {
		return err
	}
	name := f.Name()
	defer os.Remove(name)
	if _, err = f.Write(data); err == nil {
		err = f.Sync()
	}
	closeErr := f.Close()
	if err != nil {
		return err
	}
	if closeErr != nil {
		return closeErr
	}
	if err = os.Chmod(name, mode); err != nil {
		return err
	}
	return os.Rename(name, path)
}

func run() error {
	path := ""
	if len(os.Args) > 1 {
		path = os.Args[1]
	}
	if path == "--install" || path == "--uninstall" {
		return setup(path == "--install")
	}
	listener, err := net.Listen("tcp4", "127.0.0.1:0")
	if err != nil {
		return err
	}
	defer listener.Close()
	s, err := newSession(listener.Addr().String(), path)
	if err != nil {
		return err
	}
	url := "http://" + s.host + "/#desktop=" + s.token
	server := &http.Server{Handler: s, ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 30 * time.Second, WriteTimeout: 30 * time.Second}
	go func() {
		for range time.Tick(15 * time.Second) {
			if time.Now().Unix()-s.last.Load() > 300 {
				server.Close()
				return
			}
		}
	}()
	if err := launch(url); err != nil {
		return err
	}
	err = server.Serve(listener)
	if errors.Is(err, http.ErrServerClosed) {
		return nil
	}
	return err
}
func main() {
	if err := run(); err != nil {
		notify(err.Error())
		os.Exit(1)
	}
}
