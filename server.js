// server.js
const express = require('express');
const bodyParser = require('body-parser');
const jwt = require('jsonwebtoken');

const app = express();
app.use(bodyParser.json());

const PORT = 5000;
const SECRET_KEY = "mysecretkey";

// ==================== SAMPLE DATA ====================
let books = {
  "9780132350884": {
    title: "Clean Code",
    author: "Robert C. Martin",
    reviews: { "john": "Excellent guide for programmers!" }
  },
  "9780137081073": {
    title: "The Clean Coder",
    author: "Robert C. Martin",
    reviews: {}
  },
  "9781491950296": {
    title: "Learning JavaScript Design Patterns",
    author: "Addy Osmani",
    reviews: {}
  }
};

let users = [{ username: "john", password: "1234" }];

// ==================== 1. GET ALL BOOKS ====================
app.get('/books', (req, res) => {
  res.json({ books });
});

// ==================== 2. GET BOOK BY ISBN ====================
app.get('/books/isbn/:isbn', (req, res) => {
  const isbn = req.params.isbn;
  const book = books[isbn];
  if (book) return res.json(book);
  res.status(404).json({ message: "Book not found" });
});

// ==================== 3. GET BOOKS BY AUTHOR ====================
app.get('/books/author/:author', (req, res) => {
  const author = req.params.author;
  const result = Object.values(books).filter(b => b.author.toLowerCase() === author.toLowerCase());
  if (result.length) return res.json(result);
  res.status(404).json({ message: "No books by that author" });
});

// ==================== 4. GET BOOKS BY TITLE ====================
app.get('/books/title/:title', (req, res) => {
  const title = req.params.title;
  const result = Object.values(books).filter(b => b.title.toLowerCase().includes(title.toLowerCase()));
  if (result.length) return res.json(result);
  res.status(404).json({ message: "No books with that title" });
});

// ==================== 5. GET BOOK REVIEW ====================
app.get('/books/review/:isbn', (req, res) => {
  const isbn = req.params.isbn;
  if (books[isbn]) return res.json(books[isbn].reviews);
  res.status(404).json({ message: "Book not found" });
});

// ==================== 6. REGISTER USER ====================
app.post('/register', (req, res) => {
  const { username, password } = req.body;
  if (users.find(u => u.username === username)) {
    return res.status(400).json({ message: "User already exists" });
  }
  users.push({ username, password });
  res.json({ message: "User registered successfully" });
});

// ==================== 7. LOGIN USER ====================
app.post('/login', (req, res) => {
  const { username, password } = req.body;
  const user = users.find(u => u.username === username && u.password === password);
  if (!user) return res.status(401).json({ message: "Invalid credentials" });

  const token = jwt.sign({ username }, SECRET_KEY, { expiresIn: "1h" });
  res.json({ message: "Login successful", token });
});

// Middleware to verify token
function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(403).json({ message: "Token required" });

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, SECRET_KEY);
    req.user = decoded.username;
    next();
  } catch {
    res.status(401).json({ message: "Invalid token" });
  }
}

// ==================== 8. ADD/MODIFY BOOK REVIEW ====================
app.put('/review/:isbn', authenticate, (req, res) => {
  const isbn = req.params.isbn;
  const { review } = req.body;
  if (!books[isbn]) return res.status(404).json({ message: "Book not found" });

  books[isbn].reviews[req.user] = review;
  res.json({ message: "Review added/updated successfully", reviews: books[isbn].reviews });
});

// ==================== 9. DELETE REVIEW ====================
app.delete('/review/:isbn', authenticate, (req, res) => {
  const isbn = req.params.isbn;
  if (books[isbn] && books[isbn].reviews[req.user]) {
    delete books[isbn].reviews[req.user];
    return res.json({ message: "Review deleted successfully" });
  }
  res.status(404).json({ message: "Review not found" });
});

// ==================== 10. GET ALL BOOKS (Async Callback Example) ====================
function getBooksAsync(callback) {
  setTimeout(() => callback(null, books), 1000);
}
app.get('/async/books', (req, res) => {
  getBooksAsync((err, data) => {
    if (err) return res.status(500).json({ message: "Error" });
    res.json(data);
  });
});

// ==================== 11. SEARCH BY ISBN (Promises) ====================
function findBookByISBN(isbn) {
  return new Promise((resolve, reject) => {
    const book = books[isbn];
    book ? resolve(book) : reject("Book not found");
  });
}
app.get('/promise/isbn/:isbn', (req, res) => {
  findBookByISBN(req.params.isbn)
    .then(book => res.json(book))
    .catch(err => res.status(404).json({ message: err }));
});

// ==================== 12. SEARCH BY AUTHOR (Promises) ====================
function findBooksByAuthor(author) {
  return new Promise((resolve, reject) => {
    const result = Object.values(books).filter(b => b.author.toLowerCase() === author.toLowerCase());
    result.length ? resolve(result) : reject("No books found by author");
  });
}
app.get('/promise/author/:author', (req, res) => {
  findBooksByAuthor(req.params.author)
    .then(data => res.json(data))
    .catch(err => res.status(404).json({ message: err }));
});

// ==================== 13. SEARCH BY TITLE (Promises) ====================
function findBooksByTitle(title) {
  return new Promise((resolve, reject) => {
    const result = Object.values(books).filter(b => b.title.toLowerCase().includes(title.toLowerCase()));
    result.length ? resolve(result) : reject("No books found with title");
  });
}
app.get('/promise/title/:title', (req, res) => {
  findBooksByTitle(req.params.title)
    .then(data => res.json(data))
    .catch(err => res.status(404).json({ message: err }));
});

app.listen(PORT, () => console.log(`✅ Server running on port ${PORT}`));
