import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { MongoClient, ObjectId } from 'mongodb';

dotenv.config();

const app = express();
const port = Number(process.env.PORT || 3000);
const uri = process.env.MONGODB_URI;

app.use(cors());
app.use(express.json());

const livrosEmMemoria = [
    {
        id: 1,
        titulo: 'Dracula',
        autor: 'Bram Stoker',
        categoria: 'Terror',
        ano: 1897,
        status: 'aberto',
        descricao: 'Uma obra clássica de horror que acompanha a luta contra o vampiro Conde Dracula.',
    },
    {
        id: 2,
        titulo: 'O Senhor dos Anéis',
        autor: 'J. R. R. Tolkien',
        categoria: 'Fantasia',
        ano: 1954,
        status: 'em_andamento',
        descricao: 'Uma épica jornada pela Terra-média, com amizade, coragem e poder em cada página.',
    },
    {
        id: 3,
        titulo: 'O Iluminado',
        autor: 'Stephen King',
        categoria: 'Suspense',
        ano: 1977,
        status: 'concluido',
        descricao:
            'Um thriller intenso sobre isolamento, violência e o terror que habita um hotel abandonado.',
    },
];

async function conectarMongo() {
    if (!uri) {
        return null;
    }

    const client = new MongoClient(uri);
    await client.connect();
    return client.db('biblioteca').collection('livros');
}

app.get('/api/livros', async (_req, res) => {
    try {
        const collection = await conectarMongo();
        if (collection) {
            const livros = await collection.find({}).toArray();
            const dados = livros.map((livro) => ({
                ...livro,
                id: Number(livro.id ?? livro._id),
                _id: undefined,
            }));
            return res.json(dados);
        }

        return res.json(livrosEmMemoria);
    } catch (error) {
        console.error('Erro ao listar livros:', error);
        return res.json(livrosEmMemoria);
    }
});

app.get('/api/livros/:id', async (req, res) => {
    const id = Number(req.params.id);

    try {
        const collection = await conectarMongo();
        if (collection) {
            const livro = await collection.findOne({ id });
            if (!livro) {
                return res.status(404).json({ message: 'Livro não encontrado' });
            }
            const { _id, ...rest } = livro;
            return res.json({ ...rest, id: Number(rest.id) });
        }

        const livro = livrosEmMemoria.find((item) => item.id === id);
        if (!livro) {
            return res.status(404).json({ message: 'Livro não encontrado' });
        }
        return res.json(livro);
    } catch (error) {
        console.error('Erro ao buscar livro:', error);
        return res.status(500).json({ message: 'Erro interno' });
    }
});

app.post('/api/livros', async (req, res) => {
    const livro = req.body;
    const livroComId = {
        ...livro,
        id: Number(livro.id ?? Date.now()),
    };

    try {
        const collection = await conectarMongo();
        if (collection) {
            await collection.insertOne(livroComId);
            return res.status(201).json(livroComId);
        }

        livrosEmMemoria.unshift(livroComId);
        return res.status(201).json(livroComId);
    } catch (error) {
        console.error('Erro ao salvar livro:', error);
        livrosEmMemoria.unshift(livroComId);
        return res.status(201).json(livroComId);
    }
});

app.patch('/api/livros/:id', async (req, res) => {
    const id = Number(req.params.id);
    const { status } = req.body;

    try {
        const collection = await conectarMongo();
        if (collection) {
            const resultado = await collection.findOneAndUpdate(
                { id },
                { $set: { status } },
                { returnDocument: 'after' }
            );

            if (!resultado.value) {
                return res.status(404).json({ message: 'Livro não encontrado' });
            }

            const { _id, ...rest } = resultado.value;
            return res.json({ ...rest, id: Number(rest.id) });
        }

        const index = livrosEmMemoria.findIndex((item) => item.id === id);
        if (index === -1) {
            return res.status(404).json({ message: 'Livro não encontrado' });
        }

        livrosEmMemoria[index] = { ...livrosEmMemoria[index], status };
        return res.json(livrosEmMemoria[index]);
    } catch (error) {
        console.error('Erro ao atualizar status:', error);
        return res.status(500).json({ message: 'Erro interno' });
    }
});

app.delete('/api/livros/:id', async (req, res) => {
    const id = Number(req.params.id);

    try {
        const collection = await conectarMongo();
        if (collection) {
            const resultado = await collection.deleteOne({ id });
            if (resultado.deletedCount === 0) {
                return res.status(404).json({ message: 'Livro não encontrado' });
            }
            return res.status(204).send();
        }

        const index = livrosEmMemoria.findIndex((item) => item.id === id);
        if (index === -1) {
            return res.status(404).json({ message: 'Livro não encontrado' });
        }

        livrosEmMemoria.splice(index, 1);
        return res.status(204).send();
    } catch (error) {
        console.error('Erro ao excluir livro:', error);
        return res.status(500).json({ message: 'Erro interno' });
    }
});

app.listen(port, () => {
    console.log(`API rodando em http://localhost:${port}`);
});
