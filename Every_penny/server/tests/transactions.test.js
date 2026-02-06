
import request from 'supertest';
import app from '../src/server.js';
import { connect, closeDatabase, clearDatabase } from './db_setup.js';
import mongoose from 'mongoose';
import { Transaction } from '../src/models/Transaction.js';

beforeAll(async () => await connect());
afterEach(async () => await clearDatabase());
afterAll(async () => await closeDatabase());

describe('Transactions API', () => {
    let token;
    let userId;

    beforeEach(async () => {
        // Register and login to get token
        const authRes = await request(app)
            .post('/api/auth/register')
            .send({
                name: 'Tx User',
                email: 'tx@example.com',
                password: 'password123'
            });
        token = authRes.body.token;
        userId = authRes.body.user._id;
    });

    it('should create a transaction', async () => {
        const res = await request(app)
            .post('/api/transactions')
            .set('Authorization', `Bearer ${token}`)
            .send({
                amount: 50,
                type: 'Expense',
                category: new mongoose.Types.ObjectId(), // Mock category ID
                date: new Date().toISOString(),
                note: 'Test Expense'
            });
        expect(res.statusCode).toEqual(201);
        expect(res.body.transaction).toHaveProperty('_id');
        expect(res.body.transaction.amount).toBe(50);
    });

    it('should get transactions', async () => {
        // Create one first
        await request(app)
            .post('/api/transactions')
            .set('Authorization', `Bearer ${token}`)
            .send({
                amount: 100,
                type: 'Income',
                category: new mongoose.Types.ObjectId(),
                date: new Date().toISOString(),
                note: 'Test Income'
            });

        const res = await request(app)
            .get('/api/transactions')
            .set('Authorization', `Bearer ${token}`);

        expect(res.statusCode).toEqual(200);
        expect(res.body.items).toHaveLength(1);
        expect(res.body.items[0].amount).toBe(100);
    });

    it('should not allow unauthorized access', async () => {
        const res = await request(app).get('/api/transactions');
        expect(res.statusCode).toEqual(401);
    });
});
