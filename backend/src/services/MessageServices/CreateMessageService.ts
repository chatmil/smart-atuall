import { getIO } from "../../libs/socket";
import Message from "../../models/Message";
import Ticket from "../../models/Ticket";
import Whatsapp from "../../models/Whatsapp";
import axios from "axios";
import https from "https";

interface MessageData {
  id: string;
  ticketId: number;
  body: string;
  contactId?: number;
  fromMe?: boolean;
  read?: boolean;
  mediaType?: string;
  mediaUrl?: string;
  ack?: number;
  queueId?: number;
  chipNumber?: string;
}
interface Request {
  messageData: MessageData;
  companyId: number;
}

const CreateMessageService = async ({
  messageData,
  companyId
}: Request): Promise<Message> => {
  await Message.upsert({ ...messageData, companyId });

  const message = await Message.findByPk(messageData.id, {
    include: [
      "contact",
      {
        model: Ticket,
        as: "ticket",
        include: [
          "contact",
          "queue",
          {
            model: Whatsapp,
            as: "whatsapp",
            attributes: ["name"]
          }
        ]
      },
      {
        model: Message,
        as: "quotedMsg",
        include: ["contact"]
      }
    ]
  });

  if (message.ticket.queueId !== null && message.queueId === null) {
    await message.update({ queueId: message.ticket.queueId });
  }

  if (!message) {
    throw new Error("ERR_CREATING_MESSAGE");
  }

  // Envia para o CRM
  try {
    console.log("Enviando para o CRM:", {
      chipNumber: message.chipNumber,
      body: message.body,
      fromMe: message.fromMe,
      companyId: message.companyId,
      remoteJid: message.remoteJid,
      dataJson: message.dataJson
    });

    const rejectUnauthorized = process.env.SSL_REJECT_UNAUTHORIZED !== "false";

    await axios.post(
      `${process.env.CRM_URL}/api/v1/Smart2You/processmessage`,
      {
        chipNumber: message.chipNumber,
        body: message.body,
        fromMe: message.fromMe,
        companyId: message.companyId,
        remoteJid: message.remoteJid,
        dataJson: message.dataJson
        // ajuste conforme o nome do campo no seu model
        // adicione outros campos se necessário
      },
      {
        httpsAgent: new https.Agent({ rejectUnauthorized })
      }
    );
  } catch (err) {
    // Trate o erro conforme sua necessidade (log, etc)
    console.error("Erro ao enviar mensagem para o CRM:", err.message);
  }

  const io = getIO();
  io.to(message.ticketId.toString())
    .to(message.ticket.status)
    .to("notification")
    .emit(`company-${companyId}-appMessage`, {
      action: "create",
      message,
      ticket: message.ticket,
      contact: message.ticket.contact
    });

  return message;
};

export default CreateMessageService;
