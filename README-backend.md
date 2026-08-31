# Backend MongoDB para livros

## 1) Crie o arquivo .env

Copie o exemplo:

```bash
copy .env.example .env
```

Depois edite o arquivo .env com a string de conexão do MongoDB Atlas:

```env
MONGODB_URI=mongodb+srv://<usuario>:<senha>@<cluster>.mongodb.net/biblioteca?retryWrites=true&w=majority
PORT=3000
```

## 2) Inicie o backend

```bash
node server.mjs
```

## 3) Inicie o frontend Angular

```bash
npm start
```

## 4) Verifique no MongoDB Atlas

No Atlas, acesse a collection `livros` e confirme que os livros aparecem após cadastrar.
