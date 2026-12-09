import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { AdminAuthProvider } from '../context/AdminAuthContext';
import ProtectedRoute from '../components/auth/ProtectedRoute';
import AdminProtectedRoute from '../components/admin/AdminProtectedRoute';
import AdminLayout from '../layouts/AdminLayout';
import LoginPage from '../pages/LoginPage';
import { authService } from '../services/authService';
import { adminService } from '../services/adminService';
import { AUTH_TOKEN_STORAGE_KEY } from '../services/api';
import { ADMIN_TOKEN_STORAGE_KEY } from '../services/adminApi';

vi.mock('../services/authService', () => ({
  authService: {
    login: vi.fn(),
    register: vi.fn(),
    getCurrentUser: vi.fn(),
    logout: vi.fn(),
  },
}));

vi.mock('../services/adminService', () => ({
  adminService: {
    login: vi.fn(),
    getMe: vi.fn(),
    logout: vi.fn(),
    getOpenIssuesCount: vi.fn().mockResolvedValue(0),
  },
}));

describe('Passenger & Admin Authentication and Route Protection', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('renders login form and validates required email and password fields', async () => {
    const user = userEvent.setup();

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/login']}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    expect(screen.getByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^password$/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      /please enter both your email address and password/i
    );
    expect(authService.login).not.toHaveBeenCalled();
  });

  it('displays an error alert when login fails with invalid credentials', async () => {
    const user = userEvent.setup();
    authService.login.mockRejectedValueOnce({
      message: 'Invalid email or password.',
      status: 401,
    });

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/login']}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    await user.type(screen.getByLabelText(/email address/i), 'kasun@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'wrongpassword');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/invalid email or password/i);
  });

  it('authenticates passenger and redirects to intended destination on successful login', async () => {
    const user = userEvent.setup();
    authService.login.mockResolvedValueOnce({
      token: 'mock-passenger-jwt',
      user: {
        id: 'user-1',
        fullName: 'Kasun Perera',
        email: 'kasun@example.com',
        role: 'PASSENGER',
      },
    });

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={[{ pathname: '/login', state: { from: '/my-bookings' } }]}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/my-bookings" element={<div>My Bookings Target</div>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    await user.type(screen.getByLabelText(/email address/i), 'kasun@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'SecurePass123!');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText('My Bookings Target')).toBeInTheDocument();
    expect(localStorage.getItem(AUTH_TOKEN_STORAGE_KEY)).toBe('mock-passenger-jwt');
  });

  it('redirects unauthenticated visitors from ProtectedRoute to /login', async () => {
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/booking']}>
          <Routes>
            <Route path="/login" element={<div>Passenger Login Gate</div>} />
            <Route
              path="/booking"
              element={
                <ProtectedRoute>
                  <div>Private Booking Form</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    expect(await screen.findByText('Passenger Login Gate')).toBeInTheDocument();
    expect(screen.queryByText('Private Booking Form')).not.toBeInTheDocument();
  });

  it('enforces passenger/admin separation in AdminProtectedRoute', async () => {
    // Passenger token exists, but NO admin token exists
    localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, 'mock-passenger-jwt');
    authService.getCurrentUser.mockResolvedValueOnce({
      id: 'user-1',
      fullName: 'Kasun Perera',
      email: 'kasun@example.com',
      role: 'PASSENGER',
    });

    render(
      <AuthProvider>
        <AdminAuthProvider>
          <MemoryRouter initialEntries={['/admin/dashboard']}>
            <Routes>
              <Route path="/admin/login" element={<div>Admin Login Gate</div>} />
              <Route
                path="/admin/dashboard"
                element={
                  <AdminProtectedRoute>
                    <div>Admin Dashboard Secret</div>
                  </AdminProtectedRoute>
                }
              />
            </Routes>
          </MemoryRouter>
        </AdminAuthProvider>
      </AuthProvider>
    );

    expect(await screen.findByText('Admin Login Gate')).toBeInTheDocument();
    expect(screen.queryByText('Admin Dashboard Secret')).not.toBeInTheDocument();
  });

  it('allows verified ADMIN session through AdminProtectedRoute', async () => {
    localStorage.setItem(ADMIN_TOKEN_STORAGE_KEY, 'mock-admin-jwt');
    adminService.getMe.mockResolvedValueOnce({
      id: 'admin-1',
      username: 'admintrain',
      role: 'ADMIN',
    });

    render(
      <AdminAuthProvider>
        <MemoryRouter initialEntries={['/admin/dashboard']}>
          <Routes>
            <Route path="/admin/login" element={<div>Admin Login Gate</div>} />
            <Route
              path="/admin/dashboard"
              element={
                <AdminProtectedRoute>
                  <div>Admin Dashboard Allowed</div>
                </AdminProtectedRoute>
              }
            />
          </Routes>
        </MemoryRouter>
      </AdminAuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Admin Dashboard Allowed')).toBeInTheDocument();
    });
  });

  it('shows mandatory password-change popup in AdminLayout when admin.mustChangePassword is true', async () => {
    const user = userEvent.setup();
    localStorage.setItem(ADMIN_TOKEN_STORAGE_KEY, 'mock-admin-jwt');
    adminService.getMe.mockResolvedValueOnce({
      id: 'admin-1',
      username: 'admintrain',
      fullName: 'TrainTrack Administrator',
      role: 'ADMIN',
      mustChangePassword: true,
    });

    render(
      <AdminAuthProvider>
        <MemoryRouter initialEntries={['/admin/dashboard']}>
          <Routes>
            <Route path="/admin" element={<AdminLayout />}>
              <Route path="dashboard" element={<div>Admin Dashboard View</div>} />
              <Route path="profile" element={<div>Admin Profile View</div>} />
            </Route>
          </Routes>
        </MemoryRouter>
      </AdminAuthProvider>
    );

    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent(/password change is mandatory/i);

    await user.click(screen.getByRole('button', { name: /change password now/i }));

    expect(await screen.findByText('Admin Profile View')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('redirects directly to /admin/dashboard when admin credentials are entered on /login', async () => {
    const user = userEvent.setup();
    adminService.login.mockResolvedValueOnce({
      token: 'mock-admin-jwt',
      admin: {
        id: 'admin-1',
        username: 'admintrain',
        fullName: 'TrainTrack Administrator',
        role: 'ADMIN',
        mustChangePassword: true,
      },
    });

    render(
      <AuthProvider>
        <AdminAuthProvider>
          <MemoryRouter initialEntries={['/login']}>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/admin/dashboard" element={<div>Admin Portal Dashboard</div>} />
            </Routes>
          </MemoryRouter>
        </AdminAuthProvider>
      </AuthProvider>
    );

    await user.type(screen.getByLabelText(/email address/i), 'admintrain');
    await user.type(screen.getByLabelText(/^password$/i), 'train@123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText('Admin Portal Dashboard')).toBeInTheDocument();
    expect(adminService.login).toHaveBeenCalledWith({
      username: 'admintrain',
      password: 'train@123',
    });
    expect(localStorage.getItem(ADMIN_TOKEN_STORAGE_KEY)).toBe('mock-admin-jwt');
  });
});
