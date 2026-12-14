package main

import (
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"syscall"
	"unsafe"
)

const id = "NavoStudio.Document"

func message(text string, flags int) uintptr {
	body, _ := syscall.UTF16PtrFromString(text)
	title, _ := syscall.UTF16PtrFromString("Navo Studio")
	result, _, _ := syscall.NewLazyDLL("user32.dll").NewProc("MessageBoxW").Call(0, uintptr(unsafe.Pointer(body)), uintptr(unsafe.Pointer(title)), uintptr(flags))
	return result
}
func notify(text string) { message(text, 0x40) }
func launch(url string) error {
	for _, dir := range []string{"ProgramFiles(x86)", "ProgramFiles", "LOCALAPPDATA"} {
		if os.Getenv(dir) == "" {
			continue
		}
		for _, rel := range []string{`Microsoft\Edge\Application\msedge.exe`, `Google\Chrome\Application\chrome.exe`} {
			path := filepath.Join(os.Getenv(dir), rel)
			if _, err := os.Stat(path); err == nil {
				if exec.Command(path, "--app="+url, "--window-size=1250,900").Start() == nil {
					return nil
				}
			}
		}
	}
	return exec.Command(filepath.Join(os.Getenv("SystemRoot"), "explorer.exe"), url).Start()
}
func reg(args ...string) (string, error) {
	c := exec.Command(filepath.Join(os.Getenv("SystemRoot"), "System32", "reg.exe"), args...)
	c.SysProcAttr = &syscall.SysProcAttr{HideWindow: true}
	b, e := c.CombinedOutput()
	return string(b), e
}
func setup(install bool) error {
	root := `HKCU\Software\Classes\`
	ext := root + ".navo"
	folder := filepath.Join(os.Getenv("LOCALAPPDATA"), "NavoStudio")
	exe := filepath.Join(folder, "Navo.exe")
	if !install {
		if message("Remove Navo Studio's per-user file registration and installed application? Your documents stay in place.", 0x24) != 6 {
			return nil
		}
		reg("delete", ext+`\OpenWithProgids`, "/v", id, "/f")
		if current, _ := defaultValue(ext); current == id {
			reg("delete", ext, "/ve", "/f")
		}
		if _, e := reg("query", root+id); e == nil {
			if out, e := reg("delete", root+id, "/f"); e != nil {
				return fmt.Errorf("Registration removal failed. %s", out)
			}
		}
		if e := os.Remove(exe); e != nil && !os.IsNotExist(e) {
			return fmt.Errorf("Close Navo, then run Uninstall again. %w", e)
		}
		os.Remove(folder)
		notify("Navo Studio removed.")
		return nil
	}
	if message("Install Navo Studio for your Windows account and register it for .navo documents? Existing app choices will be left in place.", 0x24) != 6 {
		return nil
	}
	src, err := os.Executable()
	if err != nil {
		return err
	}
	b, err := os.ReadFile(src)
	if err != nil {
		return err
	}
	if err = os.MkdirAll(folder, 0700); err != nil {
		return err
	}
	if err = replace(exe, b, 0700); err != nil {
		return err
	}
	vals := [][]string{{root + id, "Navo document"}, {root + id + `\DefaultIcon`, `"` + exe + `",0`}, {root + id + `\shell\open\command`, `"` + exe + `" "%1"`}}
	if current, _ := defaultValue(ext); current == "" {
		vals = append(vals, []string{ext, id})
	}
	for _, v := range vals {
		if out, e := reg("add", v[0], "/ve", "/t", "REG_SZ", "/d", v[1], "/f"); e != nil {
			return fmt.Errorf("Registration failed. %s", out)
		}
	}
	if out, e := reg("add", ext+`\OpenWithProgids`, "/v", id, "/t", "REG_NONE", "/f"); e != nil {
		return fmt.Errorf("Registration failed. %s", out)
	}
	syscall.NewLazyDLL("shell32.dll").NewProc("SHChangeNotify").Call(0x08000000, 0, 0, 0)
	notify("Navo Studio is installed. Double-click Welcome.navo. If Windows asks, choose Navo and select Always.")
	return nil
}
func defaultValue(key string) (string, error) {
	v, e := reg("query", key, "/ve")
	if e != nil {
		return "", e
	}
	for _, line := range strings.Split(v, "\n") {
		if _, rest, ok := strings.Cut(line, "REG_SZ"); ok {
			return strings.TrimSpace(rest), nil
		}
	}
	return "existing", nil
}
