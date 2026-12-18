# C++ / MySQL Integration

Two small C++ programs that connect directly to the
`food_ordering_db` database using the MySQL C API (the
`libmysql.dll` client library that ships with your MySQL
Server 8.0 install). Your existing DSA files
(`array_menu_food_items.cpp`, `food_ll_cart.cpp`) are **not**
modified - these are new, separate programs.

## What each program does

| Program | Access | Purpose |
|---|---|---|
| `menu_from_db.cpp` | READ-ONLY | Loads the menu from the database into a C++ `std::vector` (like `array_menu_food_items.cpp`, but the data comes from MySQL) and prices a sample cart from the live prices (the `food_ll_cart.cpp` idea with DB prices) |
| `place_order.cpp` | WRITE | Creates one order (customer + order + order_details + total) inside a single transaction: COMMIT on success, ROLLBACK on any failure |

## Requirements

- MySQL Server 8.0 (already installed) - provides the C API
  headers (`...\include\mysql.h`) and client library
  (`...\lib\libmysql.lib` + `libmysql.dll`)
- **A 64-bit C++ compiler.** Your MSYS2 install provides one:
  `C:\msys64\ucrt64\bin\g++.exe` (GCC 16.2.0, target
  `x86_64-w64-mingw32`).
  - The MySQL 8.0 client library is 64-bit only. The old
    32-bit `C:\MinGW` g++ compiles the source but can never
    link or run against it (a 32-bit process cannot load a
    64-bit DLL), so use the MSYS2 compiler.
  - `C:\msys64\ucrt64\bin` must be on `PATH` when you
    compile - the compiler's internal programs (`cc1plus`)
    need their DLLs from that folder.

## Build

```powershell
cd "C:\Users\vs961\OneDrive\Documents\html"

# one-time: put the MSYS2 toolchain on PATH
$env:PATH = "C:\msys64\ucrt64\bin;$env:PATH"

g++ -std=c++17 -o cpp_db\menu_from_db.exe cpp_db\menu_from_db.cpp `
    -I"C:\Program Files\MySQL\MySQL Server 8.0\include" `
    "C:\Program Files\MySQL\MySQL Server 8.0\lib\libmysql.lib"

g++ -std=c++17 -o cpp_db\place_order.exe cpp_db\place_order.cpp `
    -I"C:\Program Files\MySQL\MySQL Server 8.0\include" `
    "C:\Program Files\MySQL\MySQL Server 8.0\lib\libmysql.lib"
```

Both compile cleanly with the MSYS2 toolchain (tested
2026-10-13, GCC 16.2.0).

## Run

```powershell
cd "C:\Users\vs961\OneDrive\Documents\html"

# compiler + C++ runtime DLLs, and libmysql.dll
$env:PATH = "C:\msys64\ucrt64\bin;" +
            "C:\Program Files\MySQL\MySQL Server 8.0\lib;" +
            $env:PATH

# credentials come from environment variables (never in code)
$env:DB_PASSWORD = "your_mysql_password"

.\cpp_db\menu_from_db.exe               # read-only
.\cpp_db\place_order.exe "Ravi Kumar"   # writes one order
```

## Tested (2026-10-13, against the live food_ordering_db)

`menu_from_db.exe` (read-only):

```
Connected to MySQL 8.0.46, database: food_ordering_db

Menu loaded from the database (11 items):
------------------------------------------------
ID    Dish            Price     Available
------------------------------------------------
4     biriyani        65.00     yes
2     burger          50.00     yes
... (all 11 items listed, sorted by name)
1     pizza           150.00    yes
11    popcorn         55.00     yes

Sample cart (prices read from the database):
  2 x pizza @ 150.00 = 300.00
  1 x coldrink @ 35.00 = 35.00
  Cart total: 335.00
```

`place_order.exe "C++ Test Customer"` (write):

```
Order created by C++ and committed to the database:
  order_id:    12
  customer_id: 11 (C++ Test Customer)
  total:       335
```

Verified in MySQL afterwards: order 12 contained
`pizza x2 @ 150.00 = 300.00` and `coldrink x1 @ 35.00 =
35.00`, status `placed`, total `335.00` - the same order the
Flask API creates. The test row was then deleted (orders,
order_details and the test customer), leaving the user's own
data untouched.

## Notes

- The password is read from the `DB_PASSWORD` environment
  variable - the same mechanism the Flask backend uses. It is
  never written into the C++ source.
- `place_order.exe` is the only program that writes data;
  `menu_from_db.exe` is completely read-only.
- Both programs connect to `localhost` by default; override
  with `DB_HOST`, `DB_USER`, or `DB_NAME` environment variables.
- The generated `.exe` files need `libmysql.dll` (in the
  MySQL `lib` folder) and the MSYS2 runtime DLLs
  (`libstdc++-6.dll`, `libgcc_s_seh-1.dll`, `libwinpthread-1.dll`
  in `C:\msys64\ucrt64\bin`) - the `PATH` lines above cover
  both.
