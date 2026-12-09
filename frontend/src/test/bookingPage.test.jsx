import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import BookingPage from '../pages/BookingPage';
import { AuthProvider } from '../context/AuthContext';
import { authService } from '../services/authService';
import { scheduleService } from '../services/scheduleService';
import { fareService } from '../services/fareService';
import { bookingService } from '../services/bookingService';
import { AUTH_TOKEN_STORAGE_KEY } from '../services/api';

vi.mock('../services/authService', () => ({
  authService: {
    getCurrentUser: vi.fn(),
    login: vi.fn(),
    register: vi.fn(),
    logout: vi.fn(),
  },
}));

vi.mock('../services/scheduleService', () => ({
  scheduleService: {
    getAllSchedules: vi.fn(),
  },
}));

vi.mock('../services/fareService', () => ({
  fareService: {
    calculateFare: vi.fn(),
  },
}));

vi.mock('../services/bookingService', () => ({
  bookingService: {
    createBooking: vi.fn(),
  },
}));

const MOCK_SCHEDULE = {
  _id: 'sched-1005',
  departureTime: '05:55',
  arrivalTime: '15:57',
  status: 'ON_TIME',
  trainId: {
    _id: 'train-1005',
    trainNumber: '1005',
    trainName: 'Podi Menike',
    trainType: 'EXPRESS',
    status: 'ON_TIME',
  },
  routeId: {
    _id: 'route-main',
    routeName: 'Main Line',
    originStation: { _id: 'st-cmb', name: 'Colombo Fort', code: 'FOT' },
    destinationStation: { _id: 'st-bdl', name: 'Badulla', code: 'BAD' },
  },
};

describe('BookingPage – Authenticated Passenger Autofill & Submission (AUD-016)', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    scheduleService.getAllSchedules.mockResolvedValue([MOCK_SCHEDULE]);
    fareService.calculateFare.mockResolvedValue({
      farePerPassenger: 1200,
      totalFare: 1200,
    });
  });

  it('autofills name, email, and phone from authenticated passenger account and preserves manual edits', async () => {
    const user = userEvent.setup();
    localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, 'mock-passenger-jwt');
    authService.getCurrentUser.mockResolvedValueOnce({
      _id: 'user-42',
      fullName: 'Nimal Silva',
      email: 'nimal.silva@example.com',
      phone: '0771234567',
      role: 'PASSENGER',
    });

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/booking/sched-1005']}>
          <Routes>
            <Route path="/booking/:scheduleId" element={<BookingPage />} />
            <Route path="/payment/:bookingId" element={<div>Payment Portal</div>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    const nameInput = await screen.findByPlaceholderText(/kasun perera/i);
    const emailInput = screen.getByPlaceholderText(/passenger@example.com/i);
    const phoneInput = screen.getByPlaceholderText(/0771234567/i);

    await waitFor(() => {
      expect(nameInput).toHaveValue('Nimal Silva');
      expect(emailInput).toHaveValue('nimal.silva@example.com');
      expect(phoneInput).toHaveValue('0771234567');
    });

    expect(screen.getByText(/pre-filled from your account/i)).toBeInTheDocument();

    // Manually edit passenger name and change unrelated state (travel class)
    await user.clear(nameInput);
    await user.type(nameInput, 'Kamal Perera');
    await user.click(screen.getByRole('button', { name: /first class/i }));

    // Manual edit must NOT be overwritten
    expect(nameInput).toHaveValue('Kamal Perera');
  });

  it('handles missing phone number gracefully without crashing or inventing placeholder data', async () => {
    localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, 'mock-passenger-jwt');
    authService.getCurrentUser.mockResolvedValueOnce({
      _id: 'user-43',
      fullName: 'Amaya Fernando',
      email: 'amaya@example.com',
      phone: '',
      role: 'PASSENGER',
    });

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/booking']}>
          <Routes>
            <Route path="/booking" element={<BookingPage />} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    const nameInput = await screen.findByPlaceholderText(/kasun perera/i);
    const emailInput = screen.getByPlaceholderText(/passenger@example.com/i);
    const phoneInput = screen.getByPlaceholderText(/0771234567/i);

    await waitFor(() => {
      expect(nameInput).toHaveValue('Amaya Fernando');
      expect(emailInput).toHaveValue('amaya@example.com');
    });
    expect(phoneInput).toHaveValue('');
  });

  it('submits booking payload without client-forged userId and navigates to payment', async () => {
    const user = userEvent.setup();
    localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, 'mock-passenger-jwt');
    authService.getCurrentUser.mockResolvedValueOnce({
      _id: 'user-42',
      fullName: 'Nimal Silva',
      email: 'nimal.silva@example.com',
      phone: '0771234567',
      role: 'PASSENGER',
    });
    bookingService.createBooking.mockResolvedValueOnce({ _id: 'bk-999' });

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/booking/sched-1005']}>
          <Routes>
            <Route path="/booking/:scheduleId" element={<BookingPage />} />
            <Route path="/payment/:bookingId" element={<div>Payment Redirect Success</div>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByPlaceholderText(/kasun perera/i)).toHaveValue('Nimal Silva');
    });

    await user.click(screen.getByRole('button', { name: /proceed to payment/i }));

    expect(await screen.findByText('Payment Redirect Success')).toBeInTheDocument();
    expect(bookingService.createBooking).toHaveBeenCalledTimes(1);

    const submittedPayload = bookingService.createBooking.mock.calls[0][0];
    expect(submittedPayload.userId).toBeUndefined();
    expect(submittedPayload.passengerDetails[0]).toEqual({
      name: 'Nimal Silva',
      email: 'nimal.silva@example.com',
      phone: '0771234567',
    });
  });

  it('shows an error alert when booking creation API fails', async () => {
    const user = userEvent.setup();
    localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, 'mock-passenger-jwt');
    authService.getCurrentUser.mockResolvedValueOnce({
      _id: 'user-42',
      fullName: 'Nimal Silva',
      email: 'nimal.silva@example.com',
      phone: '0771234567',
      role: 'PASSENGER',
    });
    bookingService.createBooking.mockRejectedValueOnce({
      message: 'No seats available in selected class.',
    });

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/booking/sched-1005']}>
          <Routes>
            <Route path="/booking/:scheduleId" element={<BookingPage />} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByPlaceholderText(/kasun perera/i)).toHaveValue('Nimal Silva');
    });

    await user.click(screen.getByRole('button', { name: /proceed to payment/i }));

    expect(await screen.findByText(/no seats available in selected class/i)).toBeInTheDocument();
  });
});
