const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');

const app = express();
app.use(cors());

const pool = new Pool({
    user: 'postgres', // usually 'postgres'
    password: 'ErrandMate2026!',
    host: 'errandmate-db.c1iqs2c4y7sx.ap-south-1.rds.amazonaws.com', // e.g., database-1.abc.ap-south-1.rds.amazonaws.com
    database: 'postgres',
    port: 5432,
    ssl: { rejectUnauthorized: false } 
});

app.get('/api/admin/dashboard', async (req, res) => {
    try {
        // 1. KPIs: Total Tasks and Total Volume
        const kpiResult = await pool.query(`
            SELECT 
                COUNT(id) AS total_tasks, 
                SUM(budget) AS total_volume 
            FROM errands
        `);

        // Active Runners (People who have placed at least one bid)
        const runnersResult = await pool.query(`
            SELECT COUNT(DISTINCT runner_id) AS active_runners FROM bids
        `);

        // 2. Task Status Breakdown (Completed, Pending, etc.)
        const statusResult = await pool.query(`
            SELECT status, COUNT(*) as count 
            FROM errands 
            GROUP BY status
        `);

        // 3. Top Performers (Joining Bids and Users tables)
        const topPerformersResult = await pool.query(`
            SELECT u.name, COUNT(b.id) as task_count 
            FROM bids b 
            JOIN users u ON b.runner_id = u.id 
            GROUP BY u.name 
            ORDER BY task_count DESC 
            LIMIT 5
        `);

        // 4. Location Heatmap
        const heatmapResult = await pool.query(`
            SELECT location, COUNT(*) as count 
            FROM errands 
            GROUP BY location 
            ORDER BY count DESC
        `);

        res.json({
            kpis: {
                total_tasks: kpiResult.rows[0].total_tasks || 0,
                total_volume: kpiResult.rows[0].total_volume || 0,
                active_runners: runnersResult.rows[0].active_runners || 0
            },
            statusData: statusResult.rows,
            topPerformers: topPerformersResult.rows,
            heatmapData: heatmapResult.rows
        });
    } catch (err) {
        console.error(err);
        res.status(500).send("Database Error");
    }
});

app.listen(3001, () => console.log('Admin Backend running on http://localhost:3001'));