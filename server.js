const express = require('express');
const fs = require('fs');
const path = require('path');
const marked = require('marked');
const app = express();

const POSTS_DIR = path.join(__dirname, 'posts');
app.set('view engine', 'ejs');
app.use(express.urlencoded({ extended: false }));
app.use(express.static(path.join(__dirname, 'public')));

function loadPosts() {
  const files = fs.readdirSync(POSTS_DIR)
    .filter((file) => file.endsWith('.md'))
    .sort((a, b) => fs.statSync(path.join(POSTS_DIR, b)).mtimeMs - fs.statSync(path.join(POSTS_DIR, a)).mtimeMs);

  return files.map((file) => {
    const slug = file.replace(/\.md$/, '');
    const raw = fs.readFileSync(path.join(POSTS_DIR, file), 'utf8');
    const titleMatch = raw.match(/^#\s+(.+)$/m);
    return {
      slug,
      file,
      title: titleMatch ? titleMatch[1].trim() : slug,
      excerpt: raw.split('\n').slice(0, 4).join(' ')
    };
  });
}

app.get('/', (req, res) => {
  const posts = loadPosts();
  res.render('index', { posts });
});

app.get('/post/:slug', (req, res) => {
  const slug = req.params.slug;
  const filePath = path.join(POSTS_DIR, `${slug}.md`);

  if (!fs.existsSync(filePath)) {
    return res.status(404).send('Post not found');
  }

  const markdown = fs.readFileSync(filePath, 'utf8');
  const html = marked.parse(markdown);
  res.render('post', { title: slug, html });
});

app.get('/new', (req, res) => {
  res.render('new');
});

app.post('/new', (req, res) => {
  const { title, content } = req.body;
  if (!title || !content) {
    return res.status(400).send('Title and content are required.');
  }

  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 80);

  const fileName = `${slug || 'post'}-${Date.now()}.md`;
  const filePath = path.join(POSTS_DIR, fileName);
  const markdown = `# ${title.trim()}\n\n${content.trim()}\n`;

  fs.writeFileSync(filePath, markdown, 'utf8');
  res.redirect('/');
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Blog app running at http://localhost:${PORT}`);
});
