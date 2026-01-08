const express = require('express');
const fs = require('fs').promises;
const path = require('path');

const app = express();
const PORT = 3000;
const DB_PATH = path.join(__dirname, 'database.json');

// Middleware
app.use(express.json()); // To parse JSON bodies
app.use(express.static(path.join(__dirname))); // To serve static files from the root directory

// --- API Endpoints ---

// GET /api/units - Retrieve all unit data
app.get('/api/units', async (req, res) => {
    try {
        const data = await fs.readFile(DB_PATH, 'utf8');
        res.json(JSON.parse(data));
    } catch (err) {
        console.error("Error reading database:", err);
        res.status(500).json({ message: "Error reading data." });
    }
});

// POST /api/units - Update unit data
app.post('/api/units', async (req, res) => {
    try {
        const updatedUnit = req.body;

        // Read the entire database
        const dbRaw = await fs.readFile(DB_PATH, 'utf8');
        const db = JSON.parse(dbRaw);

        // Find the index of the unit to update
        const unitIndex = db.units.findIndex(u => u.type === updatedUnit.type);

        if (unitIndex === -1) {
            return res.status(404).json({ message: `Unit type '${updatedUnit.type}' not found.` });
        }
        
        // Ensure numeric types are correctly formatted
        const sanitizedUnit = {
            ...updatedUnit,
            hp: Number(updatedUnit.hp),
            attack: Number(updatedUnit.attack),
            move: Number(updatedUnit.move),
            range: Number(updatedUnit.range),
            cost: Number(updatedUnit.cost),
        };


        // Update the unit in the array
        db.units[unitIndex] = { ...db.units[unitIndex], ...sanitizedUnit };

        // Write the entire database back to the file
        await fs.writeFile(DB_PATH, JSON.stringify(db, null, 2), 'utf8');

        res.json({ message: `Unit '${updatedUnit.type}' updated successfully.`, unit: db.units[unitIndex] });
    } catch (err) {
        console.error("Error updating database:", err);
        res.status(500).json({ message: "Error saving data." });
    }
});


// Start the server
app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
    console.log('Admin panel will be available at http://localhost:3000/admin.html');
    console.log('Game is available at http://localhost:3000');
});
