require('dotenv').config();
const express = require('express');

const app = express();
const PORT = process.env.PORT || 3000;

// alvhir middle ware mo

// route
app.use('/api/auth', require('./Routes/authRoutes'));
app.use('/api/items', require('./Routes/itemRoutes'));
app.use('/api/claims', require('./Routes/claimRoutes'));
app.use('/api/admin', require('./Routes/adminRoutes'));
app.use('/api/notifications', require('./Routes/notificationRoutes'));

app.get('/', (req, res) => {
    res.send('Lost and Found API is running');
});

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});