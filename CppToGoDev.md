# C/C++ → Go Developer's Handbook

> A side-by-side translation of common C98/C++ patterns to Go equivalents — covering types, pointers, memory, structs, interfaces, goroutines, and error handling.

---

## Key Philosophy Differences

| C/C++ | Go |
|---|---|
| Manual memory management | Garbage collected |
| Headers + source files | Single file, package-based |
| Preprocessor macros | No macros — use functions/constants |
| Multiple inheritance | No inheritance — composition + interfaces |
| Exceptions | Explicit error return values |
| Undefined behavior is common | Safe by default (bounds-checked, no dangling ptrs) |
| `void*` for generics | Generics (Go 1.18+) or `interface{}` |

---

## Variables & Types

### Declaration

**C**
```c
int x = 5;
float y;          /* uninitialized (garbage value) */
const int MAX = 100;
```

**C++**
```cpp
int x = 5;
auto y = 3.14;    // type inferred
const int MAX = 100;
```

**Go**
```go
x := 5            // short declaration, type inferred (int)
var y float64     // zero-initialized (0.0, never garbage)
const MAX = 100   // untyped constant

var x int = 5     // explicit type
var a, b, c int   // multiple same-type vars, all zero

// Zero values by type:
// int -> 0, float64 -> 0.0, string -> "", bool -> false, pointer -> nil
```

### Basic Types Comparison

| C/C++ | Go | Notes |
|---|---|---|
| `int` | `int` | Go's `int` is platform-sized (32 or 64 bit) |
| `unsigned int` | `uint` | |
| `int32_t` | `int32` | Fixed-width, explicit |
| `int64_t` | `int64` | |
| `float` | `float32` | |
| `double` | `float64` | Go default for floats |
| `char` | `byte` (alias `uint8`) | For raw bytes |
| `wchar_t` / `char32_t` | `rune` (alias `int32`) | For Unicode code points |
| `bool` | `bool` | |
| `char*` / `std::string` | `string` | Immutable, UTF-8 encoded |
| `void*` | `interface{}` or `any` | |
| `NULL` | `nil` | |

### Type Casting

**C**
```c
int x = 5;
double y = (double)x;   /* explicit cast */
```

**Go**
```go
x := 5
y := float64(x)         // explicit conversion, always required
// No implicit numeric conversions — ever
z := int(y)             // must convert back explicitly
```

---

## Pointers

### Basic Pointer Usage

**C**
```c
int x = 42;
int *p = &x;   /* p holds address of x */
*p = 100;      /* dereference to set */
printf("%d", *p);
```

**Go**
```go
x := 42
p := &x        // p is *int
*p = 100       // dereference to set
fmt.Println(*p)

// Same operators: & for address-of, * for dereference
```

### No Pointer Arithmetic

**C**
```c
int arr[] = {1, 2, 3};
int *p = arr;
p++;           /* move to next element */
printf("%d", *p); /* 2 */
```

**Go**
```go
// Pointer arithmetic is NOT allowed in Go
arr := []int{1, 2, 3}
// Use index access instead:
fmt.Println(arr[1]) // 2

// The unsafe package allows it, but almost never needed
```

### new() vs malloc()

**C**
```c
int *p = (int*)malloc(sizeof(int));
*p = 42;
free(p);       /* must free manually */
```

**C++**
```cpp
int *p = new int(42);
delete p;      // must delete manually
```

**Go**
```go
p := new(int)  // allocates, returns *int, zero-initialized
*p = 42
// No free/delete — GC handles it

// More common: use address-of a literal
p2 := &MyStruct{name: "foo"}  // returns *MyStruct
```

---

## Arrays & Slices

### Fixed Arrays

**C**
```c
int arr[5] = {1, 2, 3, 4, 5};
int len = 5;   /* must track length yourself */
arr[10] = 9;   /* undefined behavior, no bounds check */
```

**Go**
```go
arr := [5]int{1, 2, 3, 4, 5}  // fixed-size array, size is part of type
// [3]int and [5]int are DIFFERENT types
len(arr) // 5 — built-in, always accurate
arr[10] = 9 // runtime panic: index out of range (safe!)
```

### Dynamic Arrays (Slices vs vectors)

**C++**
```cpp
#include <vector>
std::vector<int> v = {1, 2, 3};
v.push_back(4);
v.size();      // 4
v[0];          // 1
```

**Go**
```go
// Slices are the primary dynamic collection
s := []int{1, 2, 3}
s = append(s, 4)   // append returns new slice (may reallocate)
len(s)             // 4
cap(s)             // underlying capacity
s[0]               // 1

// make: allocate with len and optional capacity
s2 := make([]int, 3)      // [0, 0, 0]
s3 := make([]int, 3, 10)  // len=3, cap=10

// Slice of a slice (shares underlying array — careful!)
sub := s[1:3]  // elements at index 1 and 2
```

### Iteration

**C**
```c
int arr[] = {10, 20, 30};
for (int i = 0; i < 3; i++) {
    printf("%d\n", arr[i]);
}
```

**Go**
```go
arr := []int{10, 20, 30}

// Index only
for i := 0; i < len(arr); i++ {
    fmt.Println(arr[i])
}

// range — idiomatic Go (like range-based for in C++11)
for i, v := range arr {
    fmt.Println(i, v)
}

// Value only (discard index)
for _, v := range arr {
    fmt.Println(v)
}
```

---

## Structs

### Definition & Instantiation

**C**
```c
typedef struct {
    char name[50];
    int age;
} Person;

Person p = {"Alice", 30};
p.age = 31;
```

**C++**
```cpp
struct Person {
    std::string name;
    int age;
};

Person p{"Alice", 30};
p.age = 31;
```

**Go**
```go
type Person struct {
    Name string   // Exported (public) — capitalized
    age  int      // unexported (private) — lowercase
}

p := Person{Name: "Alice", age: 30}  // named fields (preferred)
p.age = 31

// Pointer to struct
pp := &Person{Name: "Bob", age: 25}
pp.age = 26  // Go auto-dereferences: pp.age == (*pp).age
```

### Methods on Structs

**C++**
```cpp
struct Person {
    std::string name;
    int age;

    void greet() {
        std::cout << "Hi, I'm " << name << std::endl;
    }
    void birthday() { age++; }
};

Person p{"Alice", 30};
p.birthday();
```

**Go**
```go
type Person struct {
    Name string
    age  int
}

// Value receiver — gets a copy (like const method)
func (p Person) Greet() {
    fmt.Printf("Hi, I'm %s\n", p.Name)
}

// Pointer receiver — can modify the struct (like non-const method)
func (p *Person) Birthday() {
    p.age++
}

p := Person{Name: "Alice", age: 30}
p.Greet()
p.Birthday()   // Go automatically takes address when needed
```

---

## Interfaces

**C++ (virtual / abstract)**
```cpp
class Animal {
public:
    virtual std::string Sound() = 0;  // pure virtual
};

class Dog : public Animal {
public:
    std::string Sound() override { return "Woof"; }
};

Animal* a = new Dog();
a->Sound(); // "Woof"
```

**Go — implicit satisfaction (no `implements` keyword)**
```go
type Animal interface {
    Sound() string
}

type Dog struct{}

// Dog satisfies Animal automatically — no declaration needed
func (d Dog) Sound() string { return "Woof" }

type Cat struct{}
func (c Cat) Sound() string { return "Meow" }

// Use the interface
func Describe(a Animal) {
    fmt.Println(a.Sound())
}

Describe(Dog{})  // "Woof"
Describe(Cat{})  // "Meow"
```

### Type Assertion (like dynamic_cast)

**C++**
```cpp
Animal* a = new Dog();
Dog* d = dynamic_cast<Dog*>(a);
if (d) { /* it's a Dog */ }
```

**Go**
```go
var a Animal = Dog{}

// Type assertion
d, ok := a.(Dog)
if ok {
    fmt.Println("It's a Dog:", d)
}

// Type switch
switch v := a.(type) {
case Dog:
    fmt.Println("Dog:", v)
case Cat:
    fmt.Println("Cat:", v)
default:
    fmt.Println("Unknown")
}
```

---

## Error Handling

**C**
```c
FILE *f = fopen("file.txt", "r");
if (f == NULL) {
    perror("fopen failed");
    return -1;
}
```

**C++**
```cpp
try {
    throw std::runtime_error("something went wrong");
} catch (const std::exception& e) {
    std::cerr << e.what() << std::endl;
}
```

**Go — errors are values, no exceptions**
```go
import (
    "errors"
    "fmt"
    "os"
)

// Functions return (result, error)
f, err := os.Open("file.txt")
if err != nil {
    fmt.Println("Error:", err)
    return
}
defer f.Close()  // runs when function exits (like RAII destructor)

// Creating errors
err = errors.New("something went wrong")
err = fmt.Errorf("context: %w", err)  // wrapping errors

// Checking error type
var pathErr *os.PathError
if errors.As(err, &pathErr) {
    fmt.Println("Path:", pathErr.Path)
}
```

---

## defer (Go's RAII replacement)

**C++ (RAII)**
```cpp
{
    std::lock_guard<std::mutex> lock(mu);  // unlocks on scope exit
    std::ifstream f("file.txt");           // closes on scope exit
    // do work
}
```

**Go**
```go
mu.Lock()
defer mu.Unlock()    // runs when function returns, regardless of path

f, err := os.Open("file.txt")
if err != nil { return err }
defer f.Close()      // guaranteed cleanup

// defer is LIFO — last deferred runs first
defer fmt.Println("third")
defer fmt.Println("second")
defer fmt.Println("first")
// prints: first, second, third
```

---

## Functions

### Multiple Return Values (No out-parameters needed)

**C**
```c
/* Common workaround: output parameters */
int divide(int a, int b, int *remainder) {
    *remainder = a % b;
    return a / b;
}
int rem;
int q = divide(10, 3, &rem);
```

**Go**
```go
func divide(a, b int) (int, int) {
    return a / b, a % b
}

q, rem := divide(10, 3)

// Named return values
func minMax(arr []int) (min, max int) {
    min, max = arr[0], arr[0]
    for _, v := range arr[1:] {
        if v < min { min = v }
        if v > max { max = v }
    }
    return  // naked return
}
```

### Variadic Functions

**C**
```c
#include <stdarg.h>
int sum(int count, ...) { /* ... */ }
```

**Go**
```go
func sum(nums ...int) int {
    total := 0
    for _, n := range nums {
        total += n
    }
    return total
}

sum(1, 2, 3)

// Spread a slice
nums := []int{1, 2, 3}
sum(nums...)
```

### Function Values & Closures

**C++ (lambdas)**
```cpp
auto add = [](int a, int b) { return a + b; };
add(3, 4); // 7

int x = 10;
auto addX = [x](int n) { return n + x; };  // capture by value
```

**Go**
```go
add := func(a, b int) int { return a + b }
add(3, 4) // 7

// Closure — captures variables by reference
x := 10
addX := func(n int) int { return n + x }
x = 20
addX(5) // 25 — sees updated x

// Common pattern: counter
func makeCounter() func() int {
    n := 0
    return func() int {
        n++
        return n
    }
}
counter := makeCounter()
counter() // 1
counter() // 2
```

---

## Maps (Hash Maps)

**C++**
```cpp
#include <unordered_map>
std::unordered_map<std::string, int> m;
m["alice"] = 30;
m.count("alice");  // 1 if exists
m.erase("alice");
```

**Go**
```go
// map[KeyType]ValueType
m := map[string]int{
    "alice": 30,
    "bob":   25,
}

m["charlie"] = 40     // insert/update
delete(m, "alice")    // remove

// Safe lookup — always use comma-ok idiom
age, ok := m["alice"]
if ok {
    fmt.Println(age)
} else {
    fmt.Println("not found")
}
// Accessing missing key returns zero value (0 for int), does NOT panic

// Iterate
for key, val := range m {
    fmt.Println(key, val)
}

// Make with hint
m2 := make(map[string]int, 100)  // pre-allocate ~100 buckets
```

---

## Goroutines & Concurrency

### Goroutines (lightweight threads)

**C/C++**
```c
#include <pthread.h>
pthread_t t;
pthread_create(&t, NULL, myFunc, NULL);
pthread_join(t, NULL);
```

**Go**
```go
// Just add "go" — goroutine starts immediately
go func() {
    fmt.Println("running concurrently")
}()

// Named function
go myFunc()

// Goroutines are multiplexed on OS threads by the runtime
// Much cheaper than threads: start with ~2KB stack
```

### Channels (typed message passing)

**Go**
```go
// Channels replace shared memory + locks for many patterns
ch := make(chan int)       // unbuffered
ch2 := make(chan int, 10)  // buffered (capacity 10)

// Send (blocks if unbuffered and no receiver)
ch <- 42

// Receive (blocks until value available)
v := <-ch

// Goroutine + channel pattern
func producer(ch chan<- int) {  // send-only channel
    for i := 0; i < 5; i++ {
        ch <- i
    }
    close(ch)
}

ch := make(chan int)
go producer(ch)

for v := range ch {  // receive until closed
    fmt.Println(v)
}
```

### sync.WaitGroup (like pthread_join)

**Go**
```go
import "sync"

var wg sync.WaitGroup

for i := 0; i < 5; i++ {
    wg.Add(1)
    go func(n int) {
        defer wg.Done()
        fmt.Println("worker", n)
    }(i)
}

wg.Wait()  // block until all goroutines call Done()
```

### Mutex

**C++**
```cpp
std::mutex mu;
mu.lock();
// critical section
mu.unlock();
```

**Go**
```go
import "sync"

var mu sync.Mutex

mu.Lock()
defer mu.Unlock()
// critical section

// RWMutex for read-heavy workloads
var rw sync.RWMutex
rw.RLock()   // multiple readers OK
defer rw.RUnlock()
```

---

## Packages & Imports

**C/C++**
```c
#include <stdio.h>
#include "myheader.h"
```

**Go**
```go
// No headers. Import by package path.
import (
    "fmt"           // standard library
    "os"
    "strings"

    "github.com/user/repo/pkg"  // third-party (after go get)
)

// Alias
import f "fmt"
f.Println("hello")

// Blank import (side effects only, e.g. driver registration)
import _ "github.com/lib/pq"

// Exported = capitalized. Period. That's the visibility rule.
// fmt.Println — Println is exported from fmt package
```

### Package Init

```go
// init() runs automatically before main(), like __attribute__((constructor))
func init() {
    // setup, register, validate config, etc.
    // can have multiple init() in one file or package
}
```

---

## Module & Dependency Management (go mod)

Go's module system is built-in — no separate tool like conan or vcpkg needed.

### Module Paths — No, it doesn't have to be GitHub

A module path looks like a URL but it is **just a string identifier** — Go never contacts any server based on the path alone. The convention of using a domain-like path (e.g. `github.com/user/repo`) exists so that paths are globally unique, but you are not required to follow it.

```bash
# Private / internal project — no domain needed
go mod init mycompany/myproject
go mod init myapp   # even this works for a standalone binary

# Using your company's domain
go mod init mycompany.com/platform/service-name

# GitHub (most common for open-source)
go mod init github.com/yourname/myproject

# GitLab, Bitbucket, self-hosted — all work the same way
go mod init gitlab.com/yourname/myproject
go mod init bitbucket.org/yourname/myproject
go mod init git.mycompany.internal/team/myproject
```

The path only matters for:
1. **Importing your own sub-packages** — internal imports use it as a prefix
2. **Publishing** — if you want others to `go get` your module, the path must resolve to a real VCS host

### Where does `go get` actually fetch from?

```bash
# go get contacts proxy.golang.org by default (Google's module proxy)
# The proxy caches modules from any supported VCS host:
#   GitHub, GitLab, Bitbucket, Gitea, any self-hosted git server

go get github.com/gin-gonic/gin    # fetched via proxy from GitHub
go get gitlab.com/user/repo        # same proxy, different host
go get git.mycompany.com/lib       # may need GONOSUMCHECK / GOFLAGS

# To bypass the proxy entirely (fetch direct from VCS):
GONOSUMCHECK=* GOFLAGS=-mod=mod GONOSUMDB=* go get ...
# Or set permanently in the environment:
GONOSUMCHECK=git.mycompany.com/*
GOPRIVATE=git.mycompany.com/*     # disables proxy + sum check for that host
```

### Private / Internal Modules

```bash
# Tell Go to skip the public proxy and checksum DB for private hosts
export GOPRIVATE=git.mycompany.com,mycompany.internal

# Then go get works normally against your private server
go get git.mycompany.com/team/mylibrary

# GONOSUMCHECK / GONOSUMDB — if your server has no sum database
export GONOSUMDB=git.mycompany.com/*
```

### Initializing a Project

**C/C++**
```bash
# No standard way — manually create CMakeLists.txt, conanfile.txt, etc.
```

**Go**
```bash
mkdir myproject && cd myproject
go mod init mycompany/myproject   # or any path that makes sense to you
# Creates go.mod — this is your project's module root
# The module path is used as the import prefix for your own packages
```

### go.mod (like CMakeLists.txt / conanfile)

```
module mycompany/myproject

go 1.22

require (
    github.com/gin-gonic/gin v1.9.1      // from GitHub via proxy
    gitlab.com/user/somelib v0.3.0        // from GitLab via proxy
    git.mycompany.com/team/internal v1.0.0 // private, fetched direct
)
```

### Common Commands

```bash
# Add a dependency (downloads + updates go.mod and go.sum)
go get github.com/gin-gonic/gin

# Add a specific version
go get github.com/gin-gonic/gin@v1.9.1

# Upgrade to latest
go get github.com/gin-gonic/gin@latest

# Remove a dependency
go get github.com/gin-gonic/gin@none

# Download all dependencies listed in go.mod
go mod download

# Remove unused dependencies, add missing ones
go mod tidy

# Vendor dependencies into a local ./vendor directory (like vendoring in C++)
go mod vendor
```

### go.sum (lockfile — do not edit manually)

```bash
# go.sum records cryptographic hashes of every dependency version
# Commit both go.mod and go.sum to version control
# This is Go's equivalent of package-lock.json or Cargo.lock
```

### Workspaces (multi-module development)

```bash
# Useful when developing two modules side-by-side locally
# (replaces the need for replace directives in go.mod)
go work init ./mylib ./myapp
# Creates go.work — do NOT commit this to version control
```

### Local Package Structure

```
myproject/
  go.mod
  main.go
  pkg/
    math/
      math.go       // package math
    utils/
      utils.go      // package utils
```

```go
// main.go — import your own packages by module path + subdirectory
import "github.com/yourname/myproject/pkg/math"
```

### Build & Run

```bash
go build ./...        # build all packages
go build -o myapp .   # build and name the output binary
go run main.go        # compile and run directly (like scripting)
go test ./...         # run all tests (built-in, no framework needed)
go vet ./...          # static analysis
```

---

## Structs with Embedding (Composition over Inheritance)

**C++**
```cpp
struct Animal {
    std::string name;
    void breathe() { std::cout << "breathing\n"; }
};

struct Dog : public Animal {  // inheritance
    void bark() { std::cout << "woof\n"; }
};

Dog d;
d.breathe();  // inherited
d.bark();
```

**Go — embedding promotes fields and methods**
```go
type Animal struct {
    Name string
}

func (a Animal) Breathe() { fmt.Println("breathing") }

type Dog struct {
    Animal        // embedded — not a field name, promotes methods
    Breed string
}

func (d Dog) Bark() { fmt.Println("woof") }

d := Dog{Animal: Animal{Name: "Rex"}, Breed: "Lab"}
d.Breathe()   // promoted from Animal
d.Bark()
d.Name        // promoted field access
d.Animal.Name // explicit access also works
```

---

## Common Gotchas for C/C++ Developers

```go
// 1. Short variable declaration := only works inside functions
var globalX = 10  // package-level must use var

// 2. Unused imports and variables are COMPILE ERRORS
import "fmt"  // error if fmt is never used
x := 5        // error if x is never used

// 3. No semicolons — newline ends a statement
// (but the parser inserts them, so brace placement matters)
if x > 0 {    // ✅ brace MUST be on same line
}
if x > 0
{             // ❌ compile error
}

// 4. Multiple assignment is clean
a, b = b, a   // swap — no temp variable needed

// 5. Slices are reference types — assignment does NOT copy
s1 := []int{1, 2, 3}
s2 := s1       // s2 shares the underlying array
s2[0] = 99
fmt.Println(s1[0]) // 99! Use copy() for a true copy.
s3 := make([]int, len(s1))
copy(s3, s1)   // true copy

// 6. String iteration gives runes (Unicode), not bytes
for i, r := range "héllo" {
    fmt.Printf("%d: %c\n", i, r)  // byte index, rune value
}

// 7. nil != NULL in subtle ways
// nil is the zero value for pointers, slices, maps, channels, interfaces, funcs
var s []int    // nil slice — len=0, cap=0, append works fine
var m map[string]int  // nil map — reads return zero, writes PANIC
```

---

## Quick Reference

| Concept | C/C++ | Go |
|---|---|---|
| Print | `printf`, `cout` | `fmt.Println`, `fmt.Printf` |
| String format | `sprintf` | `fmt.Sprintf` |
| Heap alloc | `malloc` / `new` | `new()`, `make()`, `&T{}` |
| Free | `free` / `delete` | automatic (GC) |
| Cleanup on exit | RAII destructor | `defer` |
| Array length | manual / `sizeof` | `len()` |
| Threads | `pthread` / `std::thread` | `go func()` |
| Thread sync | mutex, condition var | channels, `sync.Mutex` |
| Generics | templates (C++) | generics `[T any]` (Go 1.18+) |
| Build | `make`, `cmake` | `go build` |
| Test | gtest, catch2 | `go test` (built-in) |
| Dependency mgmt | conan, vcpkg, manual | `go mod` (built-in) |
