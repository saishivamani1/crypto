# Use the official Python minimal image
FROM python:3.9-slim

# Set the working directory in the container
WORKDIR /app

# Copy requirements file and install dependencies
COPY requirements.txt .

# Install dependencies, including gunicorn for production serving
RUN pip install --no-cache-dir -r requirements.txt
RUN pip install --no-cache-dir gunicorn flask-cors

# Copy the rest of the application files
COPY . .

# Expose the port Vercel/Render will route to
EXPOSE 5000

# Vercel and other platforms provide a PORT environment variable.
# We bind gunicorn to 0.0.0.0 and the given PORT (defaulting to 5000 if not set).
CMD ["sh", "-c", "gunicorn --bind 0.0.0.0:${PORT:-5000} app:app"]
