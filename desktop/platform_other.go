//go:build !windows

package main

import (
	"errors"
	"fmt"
)

func launch(url string) error { fmt.Println(url); return nil }
func notify(text string)      { fmt.Println(text) }
func setup(_ bool) error      { return errors.New("File registration is for Windows only.") }
