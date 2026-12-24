import { fireEvent, render, screen } from '@testing-library/react';
import axios from 'axios';
import App from './App';

jest.mock('axios');

test('searches a city and displays its current weather', async () => {
  axios.get
    .mockResolvedValueOnce({
      data: {
        results: [
          {
            name: 'Tokyo',
            admin1: 'Tokyo',
            country: 'Japan',
            latitude: 35.68,
            longitude: 139.69,
          },
        ],
      },
    })
    .mockResolvedValueOnce({
      data: {
        current: {
          temperature_2m: 24,
          relative_humidity_2m: 65,
          apparent_temperature: 25,
          is_day: 1,
          precipitation: 0,
          weather_code: 1,
          wind_speed_10m: 8,
        },
        daily: {
          time: ['2026-06-01', '2026-06-02', '2026-06-03', '2026-06-04', '2026-06-05'],
          weather_code: [1, 2, 3, 61, 0],
          temperature_2m_max: [27, 26, 24, 22, 28],
          temperature_2m_min: [19, 18, 17, 15, 20],
        },
      },
    });

  render(<App />);

  fireEvent.change(screen.getByRole('searchbox', { name: /search for a city/i }), {
    target: { value: 'Tokyo' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Search' }));

  expect(await screen.findByRole('heading', { name: 'Tokyo' })).toBeInTheDocument();
  expect(screen.getByText('24')).toBeInTheDocument();
  expect(screen.getByRole('heading', { name: '5-day forecast' })).toBeInTheDocument();
  expect(axios.get).toHaveBeenCalledTimes(2);
});

test('asks for a city when the search is empty', () => {
  render(<App />);

  fireEvent.click(screen.getByRole('button', { name: 'Search' }));

  expect(screen.getByRole('alert')).toHaveTextContent(/enter a city name/i);
});
