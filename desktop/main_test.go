package main

import (
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestOpenAndSave(t *testing.T) {
	path := filepath.Join(t.TempDir(), "A file.navo")
	os.WriteFile(path, []byte("# Start"), 0600)
	s, e := newSession("127.0.0.1", path)
	if e != nil {
		t.Fatal(e)
	}
	save := func(key, rev string, expected int) {
		r := httptest.NewRequest("POST", "http://127.0.0.1/save", strings.NewReader("updated"))
		r.Header.Set("X-Navo", key)
		r.Header.Set("X-Revision", rev)
		w := httptest.NewRecorder()
		s.ServeHTTP(w, r)
		if w.Code != expected {
			t.Fatalf("status %d expected %d", w.Code, expected)
		}
	}
	first := digest(s.content)
	save("", first, 403)
	save(s.token, first, 200)
	save(s.token, first, 409)
	os.WriteFile(path, []byte("external"), 0600)
	save(s.token, digest(s.content), 409)
	raw, _ := os.ReadFile(path)
	if string(raw) != "external" {
		t.Fatal("outside changes lost")
	}
}
func TestReadOnly(t *testing.T) {
	if _, e := newSession("local", "other.txt"); e == nil {
		t.Fatal("extension")
	}
	s, _ := newSession("local", "")
	w := httptest.NewRecorder()
	r := httptest.NewRequest("POST", "http://local/save", nil)
	r.Header.Set("X-Navo", s.token)
	s.ServeHTTP(w, r)
	if w.Code != 404 {
		t.Fatal(w.Code)
	}
}
