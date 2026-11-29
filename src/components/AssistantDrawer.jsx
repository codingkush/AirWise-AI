import { History, MessageCircle, MessageSquare, Minus, Plus, Send, Sparkles, X } from 'lucide-react'
import { formatAssistantText } from '../data/appHelpers.js'
import { formatConversationTime } from '../data/chatHistory.js'

/**
 * AirWise AI Assistant drawer and minimized floating action button.
 * Keeps conversation state, persistence, and epoch/abort concurrency in App.jsx.
 */
export default function AssistantDrawer({
  open,
  language,
  profile,
  isThinking,
  chatProgress,
  messages,
  question,
  recentDrawerOpen,
  conversations,
  activeConversationId,
  healthSharingOffNotice,
  tourHighlight,
  tourHistoryHighlight,
  onOpen,
  onMinimize,
  onCloseAndReset,
  onNewConversation,
  onToggleRecentDrawer,
  onOpenAllHistory,
  onSelectConversation,
  onChangeQuestion,
  onSubmit,
}) {
  if (!open) {
    return (
      <button
        className={`assistant-fab ${tourHighlight ? 'tour-highlight' : ''}`}
        onClick={onOpen}
        aria-label={language === 'hi' ? 'AI सहायक खोलें' : 'Open assistant'}
      >
        <MessageCircle size={21} />
      </button>
    )
  }

  return (
    <aside
      className={`assistant ${tourHighlight ? 'tour-highlight' : ''}`}
      aria-label={language === 'hi' ? 'AirWise AI सहायक' : 'AirWise AI Assistant'}
    >
      <div className="assistant-header">
        <div className="assistant-title">
          <span><Sparkles size={16} /></span>
          <div>
            <strong>AirWise Assistant</strong>
            <small>
              <i /> {isThinking ? (language === 'hi' ? 'जवाब खोजा जा रहा है' : 'Finding the best answer') : (language === 'hi' ? 'ऑनलाइन' : 'Online')}
            </small>
          </div>
        </div>
        <div className="assistant-controls">
          <button
            type="button"
            className="assistant-icon-btn"
            onClick={onNewConversation}
            aria-label={language === 'hi' ? 'नई बातचीत' : 'New conversation'}
            title={language === 'hi' ? 'नई बातचीत' : 'New conversation'}
          >
            <Plus size={15} />
          </button>
          <button
            type="button"
            className={`assistant-icon-btn ${recentDrawerOpen ? 'active' : ''} ${tourHistoryHighlight ? 'tour-highlight-sub' : ''}`}
            onClick={onToggleRecentDrawer}
            aria-label={language === 'hi' ? 'हाल की बातचीत' : 'Recent conversations'}
            title={language === 'hi' ? 'हाल की बातचीत' : 'Recent conversations'}
            aria-expanded={recentDrawerOpen}
          >
            <History size={15} />
          </button>
          <button
            className="assistant-minimize"
            onClick={onMinimize}
            aria-label={language === 'hi' ? 'सहायक छोटा करें' : 'Minimize assistant'}
            title={language === 'hi' ? 'सहायक छोटा करें' : 'Minimize assistant'}
          >
            <Minus size={16} />
          </button>
          <button
            className="assistant-close"
            onClick={onCloseAndReset}
            aria-label={language === 'hi' ? 'सहायक बंद करें और रीसेट करें' : 'Close and reset assistant'}
            title={language === 'hi' ? 'सहायक बंद करें' : 'Close assistant'}
          >
            <X size={16} strokeWidth={2.5} />
          </button>
        </div>
      </div>

      {recentDrawerOpen && (
        <div
          className={`recent-history-panel ${tourHistoryHighlight ? 'tour-highlight-sub' : ''}`}
          role="region"
          aria-label={language === 'hi' ? 'हाल की बातचीत' : 'Recent conversations'}
        >
          <div className="recent-history-head">
            <strong>{language === 'hi' ? 'हाल की बातचीत' : 'Recent conversations'}</strong>
            <button type="button" onClick={onOpenAllHistory}>
              {language === 'hi' ? `सभी देखें (${conversations.length})` : `View all (${conversations.length})`}
            </button>
          </div>
          {conversations.length > 0 ? (
            <div className="recent-history-list">
              {conversations.slice(0, 5).map((conv) => (
                <button
                  key={conv.id}
                  type="button"
                  className={`recent-history-item ${conv.id === activeConversationId ? 'selected' : ''}`}
                  onClick={() => onSelectConversation(conv)}
                >
                  <MessageSquare size={13} />
                  <div>
                    <div className="conv-title-row">
                      <strong>{conv.title}</strong>
                      <span className="conv-lang-badge">{(conv.language || 'en').toUpperCase()}</span>
                    </div>
                    <small>{formatConversationTime(conv.updatedAt, language)}</small>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <p className="recent-history-empty">
              {language === 'hi' ? 'कोई पिछली बातचीत नहीं।' : 'No saved conversations yet.'}
            </p>
          )}
        </div>
      )}

      <div
        className="messages"
        role="log"
        aria-live="polite"
        aria-label={language === 'hi' ? 'सहायक बातचीत संदेश' : 'Assistant messages'}
      >
        {messages.map((message, index) => (
          <div key={index} className={`message ${message.role}`}>
            {message.role === 'assistant' && <span className="bot-avatar"><Sparkles size={13} /></span>}
            <div className="message-body">
              <div className="message-bubble">
                <p>{formatAssistantText(message.text)}</p>
                {Array.isArray(message.recommendations) && message.recommendations.length > 0 && (
                  <ul className="message-recs">
                    {message.recommendations.map((rec, rIdx) => (
                      <li key={rIdx}>{rec}</li>
                    ))}
                  </ul>
                )}
              </div>
              {message.role === 'assistant' && message.source && (
                <small className={`message-meta ${message.source}`}>
                  {message.source === 'openrouter' || message.source === 'gemini'
                    ? `${message.model === 'google/gemini-2.5-flash' ? 'Gemini 2.5 Flash' : (message.model || 'AI')}${message.dataStatusLabel ? ` · ${message.dataStatusLabel}` : ''}`
                    : message.source === 'fallback'
                      ? `${language === 'hi' ? 'लोकल सुरक्षा सहायक' : 'Local safety assistant'}${message.fallbackReason ? ` · ${message.fallbackReason}` : ''}`
                      : (language === 'hi' ? 'ऑफ़लाइन सुरक्षा उत्तर' : 'Offline safety assistant')}
                </small>
              )}
            </div>
          </div>
        ))}
        {isThinking && (
          <div className="thinking-status" role="status" aria-live="polite">
            <span className="thinking-dots"><i /><i /><i /></span>
            <span>{chatProgress}</span>
          </div>
        )}
      </div>

      {healthSharingOffNotice && (
        <div className="assistant-privacy-note" role="status">
          {language === 'hi'
            ? 'AI स्वास्थ्य साझाकरण बंद है — पहले के स्वास्थ्य-साझा संदेश नए AI अनुरोधों में नहीं भेजे जाएंगे (स्थानीय चैट हिस्ट्री सुरक्षित है)।'
            : 'AI health sharing is off — earlier health-shared turns are excluded from new AI requests (local chat history is kept).'}
        </div>
      )}

      <div className="quick-prompts">
        <button
          onClick={() => onChangeQuestion(
            language === 'hi'
              ? (profile === 'Mother'
                  ? 'आज मैं सुरक्षित तरीके से खाना कैसे बना सकती हूँ?'
                  : profile === 'Office'
                    ? 'आज ऑफिस जाते समय प्रदूषण से कैसे बचूं?'
                    : profile === 'Student'
                      ? 'क्या आज मेरे लिए बाहर खेल की कक्षा में जाना सुरक्षित है?'
                      : 'आज मुझे घर के अंदर क्या सावधानी रखनी चाहिए?')
              : (profile === 'Mother'
                  ? 'How can I cook safely today?'
                  : profile === 'Office'
                    ? 'How should I handle my office commute?'
                    : profile === 'Student'
                      ? 'Is it safe for me to attend sports class?'
                      : 'What should I do indoors today?'),
          )}
        >
          {language === 'hi'
            ? (profile === 'Mother' ? 'खाना बनाना सुरक्षित?' : profile === 'Office' ? 'ऑफिस जाना?' : profile === 'Student' ? 'खेल की कक्षा?' : 'घर के अंदर')
            : (profile === 'Mother' ? 'Cooking safely?' : profile === 'Office' ? 'Commute plan?' : profile === 'Student' ? 'Sports class?' : 'Indoor plan')}
        </button>
        <button
          onClick={() => onChangeQuestion(
            language === 'hi'
              ? (profile === 'Senior' ? 'प्रदूषण के किन लक्षणों पर ध्यान देना चाहिए?' : 'आज घर के अंदर हवा और वेंटिलेशन कैसे संभालें?')
              : (profile === 'Senior' ? 'What symptoms should I watch for?' : 'How should I ventilate my home?'),
          )}
        >
          {language === 'hi'
            ? (profile === 'Senior' ? 'लक्षण निगरानी' : 'घर के अंदर सुझाव')
            : (profile === 'Senior' ? 'Health watch' : 'Indoor tips')}
        </button>
      </div>

      <form className="chat-form" onSubmit={onSubmit}>
        <input
          value={question}
          onChange={(event) => onChangeQuestion(event.target.value)}
          placeholder={language === 'hi' ? 'हवा की गुणवत्ता पूछें...' : 'Ask about air quality...'}
          aria-label={language === 'hi' ? 'हवा की गुणवत्ता के बारे में प्रश्न पूछें' : 'Ask a question about air quality'}
          disabled={isThinking}
        />
        <button
          aria-label={language === 'hi' ? (isThinking ? 'उत्तर की प्रतीक्षा है' : 'संदेश भेजें') : (isThinking ? 'Waiting for response' : 'Send message')}
          disabled={isThinking}
        >
          {isThinking ? <span className="send-spinner" /> : <Send size={16} />}
        </button>
      </form>
    </aside>
  )
}
