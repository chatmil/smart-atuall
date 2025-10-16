import { Router } from "express";
import multer from "multer";
import isAuth from "../middleware/isAuth";
import uploadConfig from "../config/upload";
import tokenAuth from "../middleware/tokenAuth";
import Message from "../models/Message";
import { Op } from "sequelize";
import axios from "axios";
import "dotenv/config";
import { logger } from "../utils/logger";

const smart2youRoutes = Router();
const externalApiUrl = `${process.env.CRM_URL}/api/v1/Smart2You`;
const upload = multer(uploadConfig);

smart2youRoutes.get("/messages", async (req, res) => {
  const { companyId, remoteJid, chipNumber } = req.query;

  if (!companyId) {
    return res.status(400).json({ error: "companyId é obrigatório" });
  }
  const where: any = { companyId };
  if (remoteJid) {
    where.remoteJid = { [Op.like]: `%${remoteJid}%` };
  }
  if (chipNumber) {
    where.chipNumber = { [Op.like]: `%${chipNumber}%` };
  }
  try {
    const messages = await Message.findAll({
      where,
      order: [["createdAt", "DESC"]]
    });

    return res.json(messages);
  } catch (err) {
    return res.status(500).json({ error: "Erro ao buscar mensagens" });
  }
});

smart2youRoutes.get("/messagesto", async (req, res) => {
  const { companyId, chipNumber } = req.query;

  if (!companyId) {
    return res.status(400).json({ error: "companyId é obrigatório" });
  }

  if (!chipNumber) {
    return res.status(400).json({ error: "chipNumber é obrigatório" });
  }
  const where: any = {
    companyId: companyId,
    chipNumber: {
      [Op.not]: null,
      [Op.ne]: "",
      [Op.like]: `%${chipNumber}%`
    }
  };
  try {
    const messages = await Message.findAll({
      where,
      order: [["createdAt", "DESC"]]
    });

    return res.json(messages);
  } catch (err) {
    return res.status(500).json({ error: "Erro ao buscar mensagens" });
  }
});
// smart2youRoutes.post("/forward-message", async (req, res) => {
//   const { body, companyId, remoteJid } = req.body;

//   if (!body || !companyId || !remoteJid) {
//     return res
//       .status(400)
//       .json({ error: "body, companyId e remoteJid são obrigatórios" });
//   }

//   try {
//     // Envie o POST para o sistema externo
//     const response = await axios.post(`${externalApiUrl}/ProcessMessage`, {
//       body,
//       companyId,
//       remoteJid
//       // outros campos se necessário
//     });

//     return res
//       .status(200)
//       .json({ success: true, externalResponse: response.data });
//   } catch (err) {
//     return res
//       .status(500)
//       .json({ error: "Erro ao enviar para o sistema externo" });
//   }
// });

export default smart2youRoutes;
