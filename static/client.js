//const SERVER_URL = 'ws://10.0.20.233:3000';
const SERVER_URL = 'ws://localhost:3000';
let ws = null; // Ссылка на web socet
let clientID = null; // При подключении получим от сервера
let clientsList = [];

const chatMessagesElement = document.querySelector('#chatMessages');
const connectionStatusEl = document.querySelector('#connectionStatus');
const clientIDdisplayEl = document.querySelector('#clientDisplay');   
const onlineCountEl = document.querySelector("#onlineCount");
const messageInputEl = document.querySelector("#messageInput");
const sendButtonEl = document.querySelector('#sendBtn');
const messageTypeEl = document.querySelector('#messageType');
const recipientSelectEl = document.querySelector('#recipientSelect');
const errorMessageEl = document.querySelector("#errorMessage");

// Ф. для обработки входящих сообщений
function handleMessage(data){
    switch (data.type) {
        case 'connection':
            clientID = data.clientID;
            clientIDdisplayEl.textContent = `Ваш ID: ${clientID}`;
            ws.send(JSON.stringify({type:'userlist'}));
            setInterval(() => {
                ws.send(JSON.stringify({type:'userlist'}));
            }, 3000)
            break;
        case 'broadcast':
            if(data.sender !== clientID){ // если сообщение не наше, отрисовываем его
                addMessage(data.message, 'broadcast', data.sender, data.timestamp);
            }
            break;
        case 'userlist':
            clientsList = data.list;
            updateUsers();
            break;
        case 'chat':

            break;
        default:
            console.log('Неизыестный тип сообщения');
    }    
}

function updateUsers(){
    onlineCountEl.textContent = `Пользователей онлайн: ${clientsList.length}`
    recipientSelectEl.textContent = '';
    recipientSelectEl.insertAdjacentHTML('afterbegin', '<option value="">Выберите получателя...</option>');
    for (let user of clientsList){
        recipientSelectEl.insertAdjacentHTML('beforeend', `<option value="${user}">${user}</option>`)
    }
}

// Добавление сообщения на экран
function addMessage(text, type, sender, timestamp){
    const msgHTML = `
    <div class="message ${type}">
        <div class="message-header">
            <span>${sender} ${(type == 'broadcast') ? '(всем)' : ''}</span>
            <span class="timestamp">${formatTimestamp(timestamp)}</span>
        </div>
        <div class="message-content">${text}</div>
    </div>`
    chatMessagesElement.insertAdjacentHTML('beforeend', msgHTML);
    chatMessagesElement.scrollTop=chatMessagesElement.scrollHeight; // Чтобы по умолчанию скроллить на последнее сообщение
}

// Отправка сообщения на сервер
function sendMessage(){
    const message = messageInputEl.value.trim(); // Убираем лишние символы - пробелы
    if(!message) { return }
    
    const type = messageTypeEl.value;

    if(type === 'broadcast'){
        ws.send(JSON.stringify({
            type: 'broadcast',
            message: message
        }));
        addMessage(message, 'sent', 'Вы', new Date().toISOString());
    }
    if(type === 'chat') {
        const recipientID = recipientSelectEl.value;
        if(!recipientID){
            showError('Выберите получателя');
            return;
        }
        ws.send(JSON.stringify({
            type: 'chat',
            reciverID: recipientID,
            message: message
        }))
        addMessage(message, 'sent', `Вы -> ${recipientID}`, new Date().toISOString());
    }
    messageInputEl.value = '';
}

function showError(text){
    errorMessageEl.textContent = text;
    errorMessageEl.classList.add('show');
    setTimeout(() => {
        errorMessageEl.textContent = '';
        errorMessageEl.classList.remove('show');
    }, 3000);
}

function formatTimestamp(timestamp){
    const date = new Date(timestamp);
    return date.toLocaleTimeString('ru-RU', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    })
}

// Ф. для подключения к web socet
function connect() {
    ws = new WebSocket(SERVER_URL);
    // Подкл. ф, которые должны будут срабатывать
    ws.onopen = function(){
        console.log("Подключение к серверу установленно");        
        connectionStatusEl.textContent = "Подключено";
        connectionStatusEl.classList.add('connected'); // Подключаем css-класс
        connectionStatusEl.classList.remove('disconnected'); // Отключаем css-класс

        sendButtonEl.disabled = false; // Делаем активной кнопку для отправки сообщений        
    }
    ws.onmessage = function(event){ // Когда от сервера что-то приходит
        try{
            const data = JSON.parse(event.data);
            console.log("Получено", data);
            handleMessage(data);
        } catch(error){
            console.error('Ошибка парсинга сообщения', error);
        }
    }
    ws.onclose = function(){
        console.log("Отключено от сервера");
        connectionStatusEl.textContent = "Отключено";
        connectionStatusEl.classList.add('disconnected'); // Подключаем css-класс
        connectionStatusEl.classList.remove('connected'); // Отключаем css-класс
        sendButtonEl.disabled = true;
    }
    ws.onerror = function(error){
        console.error("Ошибка WebSocet", error);
    }
}

sendButtonEl.addEventListener('click', sendMessage);
document.addEventListener('keydown', (e) => {
    if(e.key == 'Enter' && !e.chiftKey){ // нажата Enter но не нажат Shift
        sendMessage();
    }
})

messageTypeEl.addEventListener('change', () => {
    recipientSelectEl.disabled = messageTypeEl.value !== 'chat'
})

connect();