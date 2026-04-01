// Подкл. библиотеки
const express = require("express");
const http = require("http"); 
const WebSocket = require("ws");
const cors = require("cors");
const { type } = require("os");
const { Cipheriv } = require("crypto");
const { timeStamp } = require("console");
const path = require("path");

// Создаём приложение
const app = express();
const server = http.createServer(app); // создаём сервер для http-сокета
const wss = new WebSocket.Server({server}); // сервер для общения по протоколу WebSocet

app.use(express.static(path.resolve(__dirname, './static'))); // чтобы сервер нашёл подключение
app.use(cors()); // Политика одного источника
app.use(express.json); // для чтения тела запроса в формате .json

const clients = new Map(); // массив клиентов, поодключающихся к серверу

// обработчик события на подключение клиента
wss.on('connection', (ws, req) => {
    const clientID = generateClientID();
    clients.set(clientID, ws);

    console.log(`Клиент ${clientID} подключился к серверу`);

    ws.send(JSON.stringify({
        type: 'connection',
        message: 'Подключение установленно',
        clientID: clientID
    }))

    ws.on('message', (message) => {
        try {
            const date = JSON.parse(message);
            console.log(`Получено сообщение от ${clientID}: `, date);

            //Обработка сообщений
            handleMessage(clientID, data);
        } catch (err){
            console.error('Ошибка обработки сообщения: ', err);
        }
    });
    ws.on('close', () => { // Подписываемся на отключение пользователя
        console.log(`Клиент ${clientID} отключился`);
        clients.delete(clientID);
    });
    ws.on('error', (err) => { // При внештатном закрытии соединения
        console.error(`Ошибка соединения для клиента ${clientID}: `, err);
    })
})

// Обработка сообщений (data - это сообщение)
function handleMessage(clientID, data){
    const clientWs = clients.get(clientID); // По id забираем wedSocet ws
    switch (data.type){
        case 'chat': // личка
            recieverWS = clients.get(data.recieverID);
            recieverWS.send(JSON.stringify({
                type: 'chat',
                senderID: clientID,
                message: data.message,
                timestamp: new Date().toISOString()
            }))
            break;

        case 'broadcast': // Общий чат
            // рассылаем сообщение
            broadcast({
                type: 'broadcast',
                sender: clientID,
                message: data.message,
                timestamp: new Date().toISOString()
            })
        case 'userlist':
            clientWs.send(JSON.stringify({
                type: 'userlist',
                list: Array.from(clients.keys()) // массив ключей map (clientID)
            }))
            break;
        default:
            clientWs.send(JSON.stringify({
                type: 'error',
                message: 'Неизвестный тип сообщения'
            }))
            break;
    }
}

// Метод для рассылки всем сообщения
function broadcast(message){
    clients.forEach((client, id) => {
        if(client.readyState === WebSocket.OPEN){ // Если клиент не отвалился 
            client.send(JSON.stringify(message));
        }
    })
}

// Для формирования уникального ID подкл.клиенту
function generateClientID(){
    return Date.now() + '-' + Math.random().toString(36).substring(2, 9);
}

app.get('/', (req, res) => {
    res.json({
        status: 'running',
        clients: clients.size,
        timestamp: new Date().toISOString()
    })
})

const PORT = process.env.PORT || 3000; // Из файла конфигурации или 3000
server.listen(PORT, () => {
    console.log(`Сервер запущен по адресу: http://10.0.20.34:${PORT}`)
    console.log(`WebSocet Доступен по адресу ws://10.0.20.34:${PORT}`)
})