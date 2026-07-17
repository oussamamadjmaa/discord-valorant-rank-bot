import axios from 'axios';

export const http = axios.create({
  timeout: 10_000,
  validateStatus: (status) => status >= 200 && status < 300,
});
