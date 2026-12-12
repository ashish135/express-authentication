import app from './src/app.js';
import env from './src/config/env.js';
import connectDB from './src/config/db.js';

const PORT = env.PORT;

connectDB();

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT} with url http://localhost:${PORT}`);
});