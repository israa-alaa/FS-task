const express = require('express');
const fs = require('fs/promises');
const path = require('path');
const multer = require('multer');

const app = express();
const PORT = 3000;
const filePath = './products.json';

// Middlewares
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads'))); //folder for file=>user

//  Multer => upload

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  }
});

const upload = multer({ storage });


//  Helper Functions

async function readProducts() {
  try {
    const data = await fs.readFile(filePath, 'utf8');
    return JSON.parse(data || '[]');
  } catch (err) {
    return [];
  }
}

async function writeProducts(products) {
  await fs.writeFile(filePath, JSON.stringify(products, null, 2), 'utf8');
}


// Endpoints


// GET ALL PRODUCTS
app.get('/products', async (req, res) => {
  try {
    const products = await readProducts();
    res.status(200).json({ success: true, data: products });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// GET PRODUCT BY ID
app.get('/products/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const products = await readProducts();
    const product = products.find(p => p.id === id);

    if (!product) {
      return res.status(404).json({ success: false, message: 'not exist' });
    }

    res.status(200).json({ success: true, data: product });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// 3. CREATE PRODUCT with img
app.post('/products', upload.single('image'), async (req, res) => {
  try {
    const { name, desc, price } = req.body;
    const products = await readProducts();

    const id = products.length > 0 ? products[products.length - 1].id + 1 : 1;
    const image = req.file ? `/uploads/${req.file.filename}` : null;

    const newProduct = {
      id,
      name,
      desc,
      price: Number(price),
      image
    };

    products.push(newProduct);
    await writeProducts(products);

    res.status(201).json({ success: true, message: 'Added successfully', data: newProduct });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// 4. EDIT PRODUCT BY ID (imge)
app.put('/products/:id', upload.single('image'), async (req, res) => {
  try {
    const id = Number(req.params.id);
    const products = await readProducts();
    const index = products.findIndex(p => p.id === id);

    if (index === -1) {
      return res.status(404).json({ success: false, message: 'not exist' });
    }

    const updatedImage = req.file ? `/uploads/${req.file.filename}` : products[index].image;

    products[index] = {
      ...products[index],
      ...req.body,
      price: req.body.price ? Number(req.body.price) : products[index].price,
      image: updatedImage,
      id
    };

    await writeProducts(products);

    res.status(200).json({ success: true, message: 'edit successfully', data: products[index] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// 5. DELETE PRODUCT BY ID
app.delete('/products/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    let products = await readProducts();
    const exists = products.some(p => p.id === id);

    if (!exists) {
      return res.status(404).json({ success: false, message: 'already not exist' });
    }

    products = products.filter(p => p.id !== id);
    await writeProducts(products);

    res.status(200).json({ success: true, message: `deleded ${id}` });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

//  start server
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});