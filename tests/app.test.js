const request = require('supertest');
const app = require('../app');
const pool = require('../db');

// Mock the db module
jest.mock('../db', () => ({
    query: jest.fn(),
    end: jest.fn(),
}));

describe('Hotel HK API', () => {
    afterEach(() => {
        jest.clearAllMocks();
    });

    describe('GET /status', () => {
        it('should return 200 OK', async () => {
            const res = await request(app).get('/status');
            expect(res.statusCode).toEqual(200);
            expect(res.body).toEqual({ status: 'ok' });
        });
    });

    describe('POST /auth/login', () => {
        it('should return 400 if username or password missing', async () => {
            const res = await request(app).post('/auth/login').send({});
            expect(res.statusCode).toEqual(400);
        });

        it('should return 401 for invalid credentials', async () => {
            // Mock user not found
            pool.query.mockResolvedValueOnce({ rows: [] });

            const res = await request(app).post('/auth/login').send({
                username: 'wrong',
                password: 'password'
            });
            expect(res.statusCode).toEqual(401);
        });
    });

    describe('GET /rooms', () => {
        it('should return 401 if no token provided', async () => {
            const res = await request(app).get('/rooms');
            expect(res.statusCode).toEqual(401);
        });
    });
});
