function chatmessage(sender, message) {
    return (
        <div className={`chat-message ${sender}`}>
            <p>{message}</p>
        </div>
    )
}
export default chatmessage;