# Project: Rodinne recepty

A modern web application designed for managing and browsing family recipes. This project focuses on a clean, user-friendly interface.

[Live Preview (Google Drive)](https://drive.google.com/file/d/1jrbKj4xISg4DdNxtQ3v84UJ1K5x_ULC2/view?usp=drive_link)

## 🛠️ Installation & Setup

To run this project locally, follow these steps:

1. Clone the repository:

    ```bash
    git clone [https://github.com/Ladislav1976/Rodinne-recepty.git](https://github.com/Ladislav1976/Rodinne-recepty.git)

    ```

2. Backend (api/):

```bash
cd api
python -m venv env
# Windows:
.\env\Scripts\activate
# Linux/Mac:
source env/bin/activate

pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

3. Frontend (frontend/):

```bash
    cd frontend
    npm install
    npm start
```

Production Setup (Docker)

```bash
# Build the image
docker build -t family-recipes .

# Run the container
docker run -d -p 8000:8000 --name family-recipes-app family-recipes

```

## 👨‍💻 Author

Ladislav Filka,

email: ladislav.filka@gmail.com

```

```
