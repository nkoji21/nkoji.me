---
title: C++98 で学ぶテンプレート入門
date: 2026-12-03
topic: C++
draft: false
image: /blog/cpp-templates/cover.webp
description: 関数テンプレートとクラステンプレートの基本を、C++98 の範囲で1つずつ確かめる。
---

42Tokyo の C++ の課題で学んだテンプレートの仕組みを、順に説明します。
課題に合わせて C++98 の範囲で書いていますが、ここで扱う内容は今の C++ でも変わりません。

先に理解度を確かめたい人は、記事の最後の [理解度チェック](#理解度チェック) から解いてみてください。
間違えた問題には、読むべき節へのリンクを付けています。

## テンプレートとは何か

### 型ごとに同じ関数を書くことになる

2つの変数の値を入れ替える `swap` 関数を考えます。
`int` 用に書くと、次のようになります。

```cpp
void swap(int& a, int& b) {
  int tmp = a;
  a = b;
  b = tmp;
}
```

この関数は `int` にしか使えません。
`std::string` も入れ替えたくなったら、もう1つ書く必要があります。

```cpp
void swap(std::string& a, std::string& b) {
  std::string tmp = a;
  a = b;
  b = tmp;
}
```

2つの関数を見比べると、違うのは型の名前だけです。
`double` や自作のクラスにも使いたくなれば、そのたびに同じ関数が増えていきます。
処理の中身を直したくなったときも、すべての関数を同じように直さなければなりません。

### 型を後から決められるようにする

テンプレートは、この「型の名前だけが違う」部分を空欄にして、関数を1つだけ書けるようにする仕組みです。

```cpp
template <typename T>
void swap(T& a, T& b) {
  T tmp = a;
  a = b;
  b = tmp;
}
```

1行目の `template <typename T>` は、「これから書く関数では、`T` という名前の型を空欄として使う」という宣言です。
関数の中では、`int` や `std::string` を書いていた場所に `T` を書きます。

この `swap` は、どの型の変数にも使えます。

```cpp
int a = 1;
int b = 2;
swap(a, b); // T は int になる

double x = 1.5;
double y = 2.5;
swap(x, y); // T は double になる
```

呼び出すときに `T` が何かを書いていないことに注目してください。
コンパイラが引数の型を見て、`T` を自動で決めてくれます。

:::info
`template <typename T>` は `template <class T>` と書くこともできます。
この場面ではどちらも意味は同じで、`T` にはクラスだけでなく `int` のような型も入ります。
:::

### コンパイラが型ごとの関数を作る

テンプレートは、それ自体が関数なのではなく、関数のひな形です。

`swap(a, b)` のように `int` で呼び出すと、コンパイラはひな形の `T` を `int` に置き換えた関数を作ります。
これを **テンプレートのインスタンス化** と呼びます。
`double` で呼び出せば、`double` 用の関数がもう1つ作られます。

つまり、最初に手で書いたような型ごとの関数を、コンパイラが代わりに書いてくれていることになります。
私たちが書いて直すのはひな形の1か所だけで済み、使った型の数だけ関数が作られます。

## 関数テンプレートを書く

### 大きい方を返す `max`

`swap` と同じ考え方で、2つの値のうち大きい方を返す `max` を書いてみます。

```cpp
template <typename T>
const T& max(const T& a, const T& b) {
  return (a < b) ? b : a;
}
```

`<` で比べているので、`T` には `<` で比べられる型しか使えません。
この条件はテンプレートのどこにも書かれていませんが、インスタンス化するときにコンパイラが確かめます。

たとえば、`<` を定義していない `Point` で呼び出してみます。

```cpp
struct Point {
  int x;
  int y;
};

Point p = {1, 2};
Point q = {3, 4};
max(p, q);
```

すると、次のようなエラーになります。

```text
error: invalid operands to binary expression ('const Point' and 'const Point')
note: in instantiation of function template specialization 'max<Point>' requested here
```

2行目の `in instantiation` に注目してください。
`max` を書いた時点ではエラーにならず、`Point` で呼び出して `max<Point>` をインスタンス化したときに、はじめて `<` が使えないことが分かります。

### 引数と戻り値を `const T&` にする

`max` は、引数を `T` ではなく、`const T&` で受け取っています。

値で受け取ると、呼び出すたびに引数がコピーされます。
`int` なら気になりませんが、`T` に何の型が来るかは、テンプレートを書く側には分かりません。
長い `std::string` や大きなクラスが来ることもあるので、参照で受け取ってコピーを避けます。

`const` を付けているのは、`max` が引数を書き換えないからです。
これで、`const` な変数や、`max(1, 2)` のようなリテラルも渡せるようになります。

戻り値も `const T&` なので、`max` は選んだ方の引数をコピーせず、そのまま返します。

:::warn
戻り値が参照なので、一時的な値を渡したときの結果を、参照のまま持ち続けてはいけません。

```cpp
const int& r = max(1, 2);
```

`1` と `2` はこの行が終わると消えるので、`r` は消えた値を指したままになります。
結果を残したいときは、`int r = max(1, 2);` のように値で受け取ります。
:::

### なぜ実装をヘッダに書くのか

ふつうの関数は、宣言をヘッダ (`.hpp`) に、実装をソースファイル (`.cpp`) に分けて書きます。
テンプレートを同じように分けてみます。

```cpp
// max.hpp
template <typename T>
const T& max(const T& a, const T& b);
```

```cpp
// max.cpp
#include "max.hpp"

template <typename T>
const T& max(const T& a, const T& b) {
  return (a < b) ? b : a;
}
```

```cpp
// main.cpp
#include "max.hpp"

int main() {
  max(1, 2);
  return 0;
}
```

この2つの `.cpp` をコンパイルすると、リンクの段階で失敗します。

```text
Undefined symbols for architecture arm64:
  "int const& max<int>(int const&, int const&)", referenced from:
```

`max<int>` という関数が、どこにも見つからないと言われています。

C++ では、`.cpp` ファイルを1つずつ別々にコンパイルします。

- `main.cpp` は `max<int>` を使いたいが、手元には宣言しかないので、インスタンス化できない
- `max.cpp` には中身があるが、このファイルの中で誰も `max<int>` を使っていないので、インスタンス化しない

結果として、`max<int>` はどちらのファイルでも作られません。

インスタンス化するには、使う側から中身が見えている必要があります。
そのため、テンプレートは宣言と一緒に、実装もヘッダに書きます。

```cpp
// max.hpp
template <typename T>
const T& max(const T& a, const T& b) {
  return (a < b) ? b : a;
}
```

こうすれば、`max.hpp` を include したファイルは、どれも自分で `max<int>` を作れます。

### `::max` の `::` が必要になる理由

この `max` を `std::string` で呼び出すと、今度はコンパイルの段階でエラーになります。

```cpp
std::string s = "hello";
std::string t = "world";
max(s, t);
```

```text
error: call to 'max' is ambiguous
note: candidate function [with _Tp = std::string]
note: candidate function [with T = std::string]
```

候補が2つあって、どちらを呼べばいいか決められない、というエラーです。
1つは自分で書いた `max`、もう1つは標準ライブラリの `std::max` です。

`std::max` は書いていないのに候補に入るのは、C++ に **[実引数依存の名前探索](https://ja.cppreference.com/cpp/language/adl)** (ADL) という仕組みがあるからです。
引数の型が `std` の中の型 (ここでは `std::string`) だと、関数の名前を `std` の中からも探します。
`std::max` は自分の `max` とまったく同じ形をしているので、どちらにも決められません。

:::info
`<algorithm>` を include していなくても、`<string>` などの標準ヘッダが内部で読み込んでいることがあります。
手元の環境 (macOS の clang) では、`<string>` だけでこのエラーになりました。
:::

これを避けるには、呼び出すときに名前の前に `::` を付けます。

```cpp
::max(s, t);
```

`::max` は「どの名前空間にも入っていない、いちばん外側の `max`」という意味です。
このように場所を指定した名前で呼ぶと、ADL は働かないので、自分の `max` だけが候補になります。

`swap` では、もう少し気付きにくいことが起きます。
`swap(s, t)` はエラーにならずにコンパイルが通りますが、手元の環境で確かめると、呼ばれていたのは自分の `swap` ではなく `std::swap` でした。
標準ライブラリが `std::string` 専用の `swap` を用意していて、そちらが優先されるためです。
自分のテンプレートを確実に呼びたいときは、`::swap(s, t)` のように `::` を付けます。

この記事でも、ここから先のコードでは `::` を付けて呼び出します。

## 関数を受け取るテンプレート

### 配列の要素すべてに関数を適用する

テンプレートの空欄は、1つだけとは限りません。
配列の要素1つずつに、渡された関数を適用する `forEach` を書いてみます。

```cpp
template <typename T, typename F>
void forEach(T* array, std::size_t length, F function) {
  for (std::size_t i = 0; i < length; ++i) {
    function(array[i]);
  }
}
```

空欄は2つあります。

- `T`: 配列の要素の型
- `F`: 渡される関数の型

`F` には、関数そのものを渡せます。
値を1増やす `increment` を作って、`int` の配列に適用してみます。

```cpp
void increment(int& value) {
  ++value;
}

int numbers[] = {1, 2, 3};
::forEach(numbers, 3, increment);
```

`numbers` の中身は `{2, 3, 4}` になります。

このとき、コンパイラは `T` と `F` をそれぞれ次のように決めています。

| 空欄 | 決まった型 | 決め手 |
| --- | --- | --- |
| `T` | `int` | 1つ目の引数が `int` の配列だから |
| `F` | `void (*)(int&)` | 3つ目の引数に `increment` を渡したから |

`void (*)(int&)` は 「`int&` を受け取って何も返さない関数」を指すポインタの型です。
関数の名前を引数に渡すと、その関数を指すポインタとして扱われます。

### 関数テンプレートを渡すときは型を指定する

次は、要素を1つずつ表示したくなったとします。
どの型の配列にも使えるように、表示する関数もテンプレートで書きます。

```cpp
template <typename T>
void print(const T& value) {
  std::cout << value << std::endl;
}
```

これを `increment` と同じように渡すと、コンパイルエラーになります。

```cpp
::forEach(numbers, 3, print);
```

```text
error: no matching function for call to 'forEach'
note: candidate template ignored: couldn't infer template argument 'F'
```

`F` が何の型か決められない、と言われています。

最初の節で見たとおり、`print` は関数ではなく、関数のひな形です。
`print<int>` なのか `print<double>` なのかが決まるまで、関数としては存在しません。
`forEach` の側も `F` を空欄にしているので、どちらの側からも型を決める手がかりがありません。

そこで、渡すときに型を書いて、どの `print` なのかを決めます。

```cpp
::forEach(numbers, 3, print<int>);
```

```text
2
3
4
```

`print<int>` と書いた時点で `print` がインスタンス化され、`int` 用の関数として渡せるようになります。

### `const` な配列を安全に扱う

`forEach` には、`const` な配列も渡せます。

```cpp
const int fixed[] = {10, 20, 30};
::forEach(fixed, 3, print<int>);
```

`fixed` は `const int` の配列なので、`T` は `const int` になります。
`print<int>` は `const int&` で受け取る関数なので、書き換えない約束が守られていて、問題なく呼び出せます。

では、`const` な配列に `increment` を渡すとどうなるでしょうか。

```cpp
::forEach(fixed, 3, increment);
```

```text
error: binding reference of type 'int' to value of type 'const int' drops 'const' qualifier
note: in instantiation of function template specialization 'forEach<const int, void (*)(int &)>' requested here
```

コンパイルエラーになります。
`increment` は `int&` で受け取って値を書き換える関数なので、書き換えてはいけない `const int` は渡せません。

これはエラーになってくれて良い場面ですね。
`const` と宣言した配列を書き換えるコードを、実行する前に止めてくれています。 (素晴らしい!!

`forEach` の側には、`const` のための特別な書き方は何もありません。
`T` が `int` にも `const int` にもなるので、`const` かどうかは配列の型と渡した関数の組み合わせで、コンパイラが確かめてくれます。

## クラステンプレートを書く

テンプレートは、関数だけではなくクラスにも使えます。
ここでは、作るときに要素数を決める配列のクラス `FixedArray` を作ってみます。

```cpp
template <typename T>
class FixedArray {
 public:
  explicit FixedArray(std::size_t n);
  ~FixedArray();

  std::size_t size() const;

 private:
  T* elements_;
  std::size_t size_;
};
```

関数テンプレートと同じく、`template <typename T>` を付けて、要素の型を `T` にしています。
使うときは、型を `< >` で指定します。

```cpp
FixedArray<int> numbers(3);
FixedArray<std::string> words(2);
```

関数テンプレートでは、コンパイラが引数から `T` を決めてくれました。
`FixedArray` では、引数の `3` は要素数で、要素の型とは関係がありません。
コンパイラには `T` を推測する手がかりがないので、`< >` を省くとエラーになります。

```text
error: use of class template 'FixedArray' requires template arguments
```

### 宣言と実装を `.hpp` と `.tpp` に分ける

関数テンプレートと同じ理由で、クラステンプレートのメンバ関数も、実装をヘッダに書く必要があります。
使う側のファイルが、`FixedArray<int>` や `FixedArray<std::string>` を自分でインスタンス化するためです。

すべてをクラスの中に書くこともできますが、メンバ関数が増えると、クラスの全体像が見えにくくなります。
そこでよく使われるのが、実装を `.tpp` という別のファイルに書いて、ヘッダの最後で読み込む書き方です。

```cpp
// FixedArray.hpp
#ifndef FIXED_ARRAY_HPP
#define FIXED_ARRAY_HPP

#include <cstddef>

template <typename T>
class FixedArray {
  // 上と同じ宣言
};

#include "FixedArray.tpp"

#endif
```

```cpp
// FixedArray.tpp
template <typename T>
FixedArray<T>::FixedArray(std::size_t n) : elements_(new T[n]()), size_(n) {}

template <typename T>
FixedArray<T>::~FixedArray() {
  delete[] elements_;
}

template <typename T>
std::size_t FixedArray<T>::size() const {
  return size_;
}
```

`.tpp` は「template の実装」という意味でよく使われる拡張子で、コンパイラにとって特別な意味はありません。
`FixedArray.hpp` を include すると、最後の行で `FixedArray.tpp` も読み込まれるので、コンパイラから見ればヘッダにすべて書いたのと同じになります。
一方で人から見ると、ふつうのクラスの `.hpp` と `.cpp` のように、宣言と実装が分かれて読めます。

`.tpp` に書くメンバ関数には、1つずつ次の2つが必要です。

- 先頭の `template <typename T>`
- 関数名の前の `FixedArray<T>::`

クラスの外に書くと、どのクラスの、どの型用のメンバなのかをコンパイラが知る手がかりがなくなるので、毎回書きます。

:::warn
`.tpp` は、ヘッダから読み込まれる前提のファイルです。
`.cpp` のように単体でコンパイルすると、`FixedArray` の宣言が見えないのでエラーになります。

```text
error: no template named 'FixedArray'
```

Makefile のソースファイルの一覧にも入れません。
:::

### `new T[n]()` の `()` と値初期化

コンストラクタでは、要素を `new T[n]()` で確保しています。
最後の `()` を付けるかどうかで、要素の初期値が変わります。

`int` 1つで比べてみます。

```cpp
int* a = new int;   // 値が決まっていない
int* b = new int(); // 0 になる
```

`()` を付けない `new int` では、`int` は初期化されません。
中に何が入っているかは分からず、読むだけで未定義動作になります。

:::info
未定義動作は、C++ の規格が「何が起きても保証しない」と決めている動作です。
たまたま動くこともあれば、クラッシュすることも、別の場所の値が壊れることもあります。
:::

`()` を付けた `new int()` は **値初期化** という初期化になり、`int` なら `0` になります。
配列でも同じで、`new int[3]()` と書くと、3つの要素すべて `0` になります。

一方、`std::string` のようなクラスの要素は、`()` があってもなくても、コンストラクタが呼ばれて空の文字列になります。

|   | `new T[n]` | `new T[n]()` |
| --- | --- | --- |
| `T` が `int` | 値が決まっていない | すべて `0` |
| `T` が `std::string` | すべて空の文字列 | すべて空の文字列 |

テンプレートでは、`T` に何の型が来るかを書く側は知りません。
`()` を付けておけば、`int` が来ても `std::string` が来ても、要素は決まった値で始まります。

### `operator[]` を `const` 版と非 `const` 版の2つ用意する理由

ふつうの配列と同じように `numbers[0]` の形で要素を読み書きできるようにします。
`[]` は `operator[]` というメンバ関数として定義できます。

```cpp
template <typename T>
T& FixedArray<T>::operator[](std::size_t index) {
  return elements_[index];
}
```

戻り値を `T&` にしているので、返ってきた要素にそのまま代入できます。

```cpp
FixedArray<int> numbers(3);
numbers[0] = 42;
```

ところが、これだけでは困る場面があります。
配列を書き換えない関数は、ふつう `const` 参照で受け取ります。

```cpp
template <typename T>
void printAll(const FixedArray<T>& array) {
  for (std::size_t i = 0; i < array.size(); ++i) {
    std::cout << array[i] << " ";
  }
  std::cout << std::endl;
}
```

この `array[i]` がコンパイルエラーになります。

```text
error: no viable overloaded operator[] for type 'const FixedArray<int>'
```

`const` なオブジェクトに対して呼べるのは、末尾に `const` が付いたメンバ関数だけです。
いまの `operator[]` は要素を書き換えられる `T&` を返すので、`const` なオブジェクトには使えません。

そこで、読むための `const` 版をもう1つ用意します。

```cpp
template <typename T>
const T& FixedArray<T>::operator[](std::size_t index) const {
  return elements_[index];
}
```

違いは2か所だけです。

- 末尾の `const`: `const` なオブジェクトからも呼べる
- 戻り値の `const T&`: 返した要素を書き換えさせない

`numbers[0] = 42;` のようにふつうのオブジェクトで使えば非 `const` 版が、`printAll` の中のように `const` なオブジェクトで使えば `const` 版が、コンパイラによって自動で選ばれます。

:::warn
ここで書いた `operator[]` は、`index` が範囲内かを確かめていません。
範囲外を指定すると、確保していないメモリを読み書きしてしまい、未定義動作になります。

実際に使うクラスでは、`index` が `size_` 以上なら例外を投げるなどして、範囲外のアクセスを防ぎます。
:::

### コピーしても互いに影響しない配列を作る

`FixedArray` をコピーしてみます。

```cpp
FixedArray<int> a(3);
FixedArray<int> b(a);
```

コピーコンストラクタを自分で書いていないと、コンパイラが自動で作ったものが使われます。
自動で作られるコピーは、メンバを1つずつそのまま写すだけです。
`elements_` はポインタなので、写されるのはアドレスで、配列の中身ではありません。

その結果、`a` と `b` が同じ配列を指すことになります。
片方を書き換えるともう片方も変わってしまいますし、2つのデストラクタが同じ配列を2回 `delete[]` します。

二重に解放するのは未定義動作で、何も起きずに終わってしまうこともあります。
AddressSanitizer (`-fsanitize=address`) を付けてコンパイルすると、ちゃんと検出できます。

```text
==38393==ERROR: AddressSanitizer: attempting double-free on 0x6020000000f0 in thread T0:
```

これを防ぐには、配列の中身ごと新しく作り直すコピーコンストラクタを書きます。

```cpp
template <typename T>
FixedArray<T>::FixedArray(const FixedArray& other)
    : elements_(new T[other.size_]()), size_(other.size_) {
  for (std::size_t i = 0; i < size_; ++i) {
    elements_[i] = other.elements_[i];
  }
}
```

新しい配列を確保してから、要素を1つずつ写しています。
これで `a` と `b` は別々の配列を持つようになります。

```cpp
FixedArray<int> a(3);
a[0] = 1;

FixedArray<int> b(a);
b[0] = 100;

std::cout << a[0] << " " << b[0] << std::endl;
```

```text
1 100
```

`b` を書き換えても、`a` は `1` のままです。

:::info
引数の型が `FixedArray<T>` ではなく `FixedArray` になっていることに気づいたかもしれません。
`FixedArray<T>::` の後ろでは、`FixedArray` と書くだけで `FixedArray<T>` を指します。
:::

代入演算子も、同じ理由で自分で書きます。

```cpp
template <typename T>
FixedArray<T>& FixedArray<T>::operator=(const FixedArray& other) {
  if (this != &other) {
    T* fresh = new T[other.size_]();
    for (std::size_t i = 0; i < other.size_; ++i) {
      fresh[i] = other.elements_[i];
    }
    delete[] elements_;
    elements_ = fresh;
    size_ = other.size_;
  }
  return *this;
}
```

ポイントは、古い配列を `delete[]` するのを、新しい配列の準備が終わってからにしていることです。

先に古い配列を消してしまうと、そのあとの `new` がメモリ不足で失敗したとき、`elements_` は消えた配列を指したまま残ります。
新しい配列を作って要素を写し終えてから古い配列を消せば、途中で失敗しても、元の配列はそのまま残ります。

最初の `if (this != &other)` は `a = a;` のように自分自身を代入したときに、無駄なコピーをしないための確認です。

最後に、クラスの宣言にもコピーコンストラクタと代入演算子を足しておきます。

```cpp
template <typename T>
class FixedArray {
 public:
  explicit FixedArray(std::size_t n);
  FixedArray(const FixedArray& other);
  FixedArray& operator=(const FixedArray& other);
  ~FixedArray();

  T& operator[](std::size_t index);
  const T& operator[](std::size_t index) const;

  std::size_t size() const;

 private:
  T* elements_;
  std::size_t size_;
};
```

## まとめ

- テンプレートは、型を空欄にした関数やクラスのひな形で、使った型ごとにコンパイラがインスタンス化する
- インスタンス化するには中身が見えている必要があるので、実装はヘッダに書く。クラステンプレートでは、`.tpp` に分けて、ヘッダの最後で読み込む書き方がある
- 引数が `std` の型だと、ADL で `std` の関数も候補に入る。自分のテンプレートを確実に呼ぶには `::` を付ける
- 関数テンプレートを引数に渡すときは、`print<int>` のように型を指定してインスタンス化する
- `const` は `T` の一部として扱われるので、`const` な配列を書き換える組み合わせはコンパイラが止めてくれる
- `new T[n]()` の `()` を付けておけば、どんな `T` でも要素は決まった値で始まる
- `operator[]` は `const` 版も用意しないと、`const` なオブジェクトから要素を読めない
- ポインタを持つクラスは、コピーコンストラクタと代入演算子で、中身ごと作り直す

## 理解度チェック

選択肢を押すと、正解かどうかと、読み直すとよい節が出ます。
問題は、記事の内容をもとに生成AIに作ってもらいました。

:::quiz
テンプレートで書いた `swap` を、`int` の変数で `swap(a, b)` と呼んだとき、コンパイラがしていることはどれでしょう。

- [ ] 実行時に引数の型を調べて、処理を切り替える
- [x] `T` を `int` に置き換えた関数を作る
- [ ] 標準ライブラリにある `int` 用の `swap` を呼ぶ

コンパイラは、呼び出しに使った型ごとに `T` を置き換えた関数を作ります。これがインスタンス化です。
→ [コンパイラが型ごとの関数を作る](#コンパイラが型ごとの関数を作る)
:::

:::quiz
テンプレートの宣言を `max.hpp` に、実装を `max.cpp` に分けて、`main.cpp` から使うとどうなるでしょう。

- [x] リンクの段階で、`max<int>` が見つからずに失敗する
- [ ] 問題なく動く
- [ ] `max.cpp` をコンパイルする段階で失敗する

`main.cpp` には宣言しかなく、`max.cpp` では誰も `max<int>` を使っていないので、どちらのファイルでも `max<int>` が作られません。
→ [なぜ実装をヘッダに書くのか](#なぜ実装をヘッダに書くのか)
:::

:::quiz
自分で関数テンプレート `max` を書いたとします。`std::string` の `s` と `t` に対して、`::` を付けずに `max(s, t)` と呼ぶとどうなるでしょう。

- [ ] 自分で書いた `max` が呼ばれる
- [ ] 標準ライブラリの `std::max` が呼ばれる
- [x] 候補が2つあって決められず、コンパイルエラーになる

引数が `std` の型なので、ADL によって `std::max` も候補に入り、自分の `max` と区別がつかなくなります。
→ [`::max` の `::` が必要になる理由](#max-の--が必要になる理由)
:::

:::quiz
配列の要素ごとに関数を呼ぶ関数テンプレート `forEach(array, length, function)` があります。表示用の関数テンプレート `print` を `::forEach(numbers, 3, print);` と渡すとコンパイルエラーになります。その理由はどれでしょう。

- [ ] `print` が `int` を受け取れないから
- [ ] `forEach` には関数テンプレートを渡せないから
- [x] `print` はひな形で、どの型用の関数なのかが決まらないから

`print` は型が決まるまで関数として存在しないので、`print<int>` のように型を指定して渡します。
→ [関数テンプレートを渡すときは型を指定する](#関数テンプレートを渡すときは型を指定する)
:::

:::quiz
`forEach` は配列を `T* array` で受け取ります。`const int fixed[] = {10, 20, 30};` を渡したとき、`T` は何になるでしょう。

- [x] `const int`
- [ ] `int`
- [ ] `const int&`

`const` は要素の型の一部として扱われるので、`T` は `const int` になります。
→ [`const` な配列を安全に扱う](#const-な配列を安全に扱う)
:::

:::quiz
`new int[3]()` で確保した要素の値はどうなるでしょう。

- [ ] 値が決まっていない
- [x] すべて `0`
- [ ] 最初の要素だけ `0` で、残りは決まっていない

最後の `()` があると値初期化になり、`int` の要素はすべて `0` になります。
→ [`new T[n]()` の `()` と値初期化](#new-tn-の--と値初期化)
:::

:::quiz
要素の型を `T` とする配列のクラステンプレート `FixedArray<T>` を作ります。`const FixedArray<int>&` で受け取った `array` の要素を `array[i]` で読むために必要なものはどれでしょう。

- [x] 末尾に `const` が付いた `operator[]`
- [ ] `T&` を返す `operator[]`
- [ ] コピーコンストラクタ

`const` なオブジェクトから呼べるのは、末尾に `const` が付いたメンバ関数だけです。
→ [`operator[]` を `const` 版と非 `const` 版の2つ用意する理由](#operator-を-const-版と非-const-版の2つ用意する理由)
:::

:::quiz
`FixedArray<T>` は、`new T[n]()` で確保した配列をポインタで持ち、デストラクタで `delete[]` します。コピーコンストラクタを自分で書かずに `FixedArray<int> b(a);` とコピーすると、どうなるでしょう。

- [ ] コピーできず、コンパイルエラーになる
- [ ] 配列の中身ごとコピーされる
- [x] `a` と `b` が同じ配列を指し、同じ配列が2回 `delete[]` される

自動で作られるコピーはポインタのアドレスを写すだけなので、2つのオブジェクトが同じ配列を指し、二重に解放されます。
→ [コピーしても互いに影響しない配列を作る](#コピーしても互いに影響しない配列を作る)
:::

## 参考

- [テンプレート - cppreference.com](https://ja.cppreference.com/cpp/language/templates)
- [関数テンプレート - cppreference.com](https://ja.cppreference.com/cpp/language/function_template)
- [クラステンプレート - cppreference.com](https://ja.cppreference.com/cpp/language/class_template)
- [実引数依存の名前探索 - cppreference.com](https://ja.cppreference.com/cpp/language/adl)
- [値初期化 - cppreference.com](https://ja.cppreference.com/cpp/language/value_initialization)
- [コピーコンストラクタ - cppreference.com](https://ja.cppreference.com/cpp/language/copy_constructor)
- [コピー代入演算子 - cppreference.com](https://ja.cppreference.com/cpp/language/copy_assignment)
- [未定義動作 - cppreference.com](https://ja.cppreference.com/cpp/language/ub)
