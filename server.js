const express = require("express");
const fs = require("fs");
const path = require("path");
const cors = require("cors");

const app = express();
const PORT = 5300;

app.use(cors());
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

// Servir arquivos estáticos da raiz do projeto
app.use(express.static(__dirname));

// --- ROTAS DE PRODUTOS ---

app.post("/api/salvar-imagem", express.json({ limit: "50mb" }), (req, res) => {
  try {
    const { nomeArquivo, imagemBase64 } = req.body;
    if (!nomeArquivo || !imagemBase64) {
      return res.status(400).json({ erro: "Dados incompletos para a imagem." });
    }

    const base64Data = imagemBase64.replace(/^data:image\/\w+;base64,/, "");
    const buffer = Buffer.from(base64Data, "base64");

    const dirImg = path.join(__dirname, "imgvenda");
    if (!fs.existsSync(dirImg)) {
      fs.mkdirSync(dirImg, { recursive: true });
    }

    const caminhoDestino = path.join(dirImg, nomeArquivo);
    fs.writeFileSync(caminhoDestino, buffer);

    console.log(`🖼️ Imagem de produto salva: ${nomeArquivo}`);
    res.json({
      sucesso: true,
      mensagem: `Imagem ${nomeArquivo} salva com sucesso!`,
    });
  } catch (err) {
    console.error("Erro ao salvar imagem:", err);
    res.status(500).json({ erro: "Erro interno ao salvar imagem." });
  }
});

app.post("/api/salvar-json", express.json({ limit: "50mb" }), (req, res) => {
  try {
    const dadosProdutos = req.body;

    const dirData = path.join(__dirname, "data");
    if (!fs.existsSync(dirData)) {
      fs.mkdirSync(dirData, { recursive: true });
    }

    const caminhoJson = path.join(dirData, "produtos.json");
    fs.writeFileSync(
      caminhoJson,
      JSON.stringify(dadosProdutos, null, 2),
      "utf8",
    );

    console.log(`📦 produtos.json atualizado! Total: ${dadosProdutos.length}`);
    res.json({
      sucesso: true,
      mensagem: "produtos.json atualizado com sucesso!",
    });
  } catch (err) {
    console.error("Erro ao salvar JSON:", err);
    res.status(500).json({ erro: "Erro interno ao salvar JSON." });
  }
});

// --- ROTAS DE PUBLICIDADE (CARROSSEL) ---

app.post(
  "/api/salvar-pub-imagem",
  express.json({ limit: "50mb" }),
  (req, res) => {
    try {
      const { nomeArquivo, imagemBase64 } = req.body;
      if (!nomeArquivo || !imagemBase64) {
        return res
          .status(400)
          .json({ erro: "Dados incompletos para o banner." });
      }

      const base64Data = imagemBase64.replace(/^data:image\/\w+;base64,/, "");
      const buffer = Buffer.from(base64Data, "base64");

      const dirImgsys = path.join(__dirname, "imgsistema");
      if (!fs.existsSync(dirImgsys)) {
        fs.mkdirSync(dirImgsys, { recursive: true });
      }

      const caminhoDestino = path.join(dirImgsys, nomeArquivo);
      fs.writeFileSync(caminhoDestino, buffer);

      console.log(
        `📢 Banner de publicidade salvo em imgsistema/: ${nomeArquivo}`,
      );
      res.json({
        sucesso: true,
        mensagem: `Banner ${nomeArquivo} salvo com sucesso!`,
      });
    } catch (err) {
      console.error("Erro ao salvar banner:", err);
      res.status(500).json({ erro: "Erro interno ao salvar banner." });
    }
  },
);

app.post(
  "/api/salvar-pub-json",
  express.json({ limit: "50mb" }),
  (req, res) => {
    try {
      const dadosPub = req.body;

      const dirData = path.join(__dirname, "data");
      if (!fs.existsSync(dirData)) {
        fs.mkdirSync(dirData, { recursive: true });
      }

      const caminhoJson = path.join(dirData, "publicidade.json");
      fs.writeFileSync(caminhoJson, JSON.stringify(dadosPub, null, 2), "utf8");

      console.log(`📦 publicidade.json atualizado no disco!`);
      res.json({
        sucesso: true,
        mensagem: "publicidade.json atualizado com sucesso!",
      });
    } catch (err) {
      console.error("Erro ao salvar JSON de publicidade:", err);
      res
        .status(500)
        .json({ erro: "Erro interno ao salvar JSON de publicidade." });
    }
  },
);

app.listen(PORT, () => {
  console.log(`🚀 Servidor local rodando em http://192.168.0.131:${PORT}`);
});
