package main

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"testing/fstest"
)

func TestDemoHandler(t *testing.T) {
	handler := demoHandler(fstest.MapFS{
		"index.html":         {Data: []byte("<html>BankUI</html>")},
		"client.config.json": {Data: []byte("{}")},
		"assets/app-abc.js":  {Data: []byte("export {};")},
		"notes.txt":          {Data: []byte("private fixture")},
	})
	tests := []struct {
		name, method, path, body, cache string
		status                          int
	}{
		{"health", "GET", "/healthz", "ok\n", "no-store", http.StatusOK},
		{"root", "GET", "/", "<html>BankUI</html>", "no-store", http.StatusOK},
		{"config", "GET", "/client.config.json", "{}", "no-store", http.StatusOK},
		{"asset", "GET", "/assets/app-abc.js", "export {};", "immutable", http.StatusOK},
		{"unknown asset", "GET", "/assets/missing.js", "", "no-store", http.StatusNotFound},
		{"no directory listing", "GET", "/assets/", "", "no-store", http.StatusNotFound},
		{"outside public routes", "GET", "/notes.txt", "", "no-store", http.StatusNotFound},
		{"static routes only", "POST", "/", "", "no-store", http.StatusMethodNotAllowed},
		{"asset response metadata", "HEAD", "/assets/app-abc.js", "", "immutable", http.StatusOK},
	}
	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			recorder := httptest.NewRecorder()
			handler.ServeHTTP(recorder, httptest.NewRequest(test.method, test.path, nil))
			if recorder.Code != test.status {
				t.Fatalf("status = %d, want %d", recorder.Code, test.status)
			}
			if !strings.Contains(recorder.Header().Get("Cache-Control"), test.cache) {
				t.Fatalf("unexpected cache policy %q", recorder.Header().Get("Cache-Control"))
			}
			if !strings.Contains(recorder.Header().Get("Content-Security-Policy"), "frame-ancestors 'none'") {
				t.Fatal("frame policy missing")
			}
			if test.body != "" && recorder.Body.String() != test.body {
				t.Fatalf("body = %q, want %q", recorder.Body.String(), test.body)
			}
			if test.method == http.MethodHead && recorder.Body.Len() != 0 {
				t.Fatal("HEAD unexpectedly returned a body")
			}
		})
	}
}
