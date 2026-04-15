import { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send, Loader2, Minus, RotateCcw } from 'lucide-react';
import api from '../../services/api';

export default function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  // ── Auto-scroll vers le bas à chaque nouveau message ──
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, loading]);

  const handleSend = async (text) => {
    const userMessage = (text || message).trim();
    if (!userMessage || loading) return;

    setMessage('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setLoading(true);

    try {
      const response = await api.post('/chat/', { message: userMessage });

      setMessages(prev => [...prev, {
        role: 'assistant',
        content: response.data.response
      }]);
    } catch (error) {
      console.error('Erreur chat:', error);

      const status = error.response?.status;
      let errorMsg = "Désolé, une erreur s'est produite. Veuillez réessayer.";

      if (status === 503) {
        errorMsg = "Le modèle IA est en cours de chargement. Réessayez dans quelques secondes.";
      } else if (status === 401) {
        errorMsg = "Votre session a expiré. Veuillez vous reconnecter.";
      } else if (!error.response) {
        errorMsg = "Impossible de contacter le serveur. Vérifiez votre connexion.";
      }

      setMessages(prev => [...prev, {
        role: 'assistant',
        content: errorMsg,
        isError: true
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleClear = () => {
    setMessages([]);
  };

  // ── Suggestions rapides ──
  const suggestions = [
    "Indicateurs nationaux ?",
    "Résumé du rapport Q4 2025",
    "Filières en déficit ?"
  ];

  return (
    <>
      {/* Bouton flottant */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 right-6 bg-[#1e3a5f] hover:bg-[#2d5a8f] text-white rounded-full p-4 shadow-lg transition-all duration-300 hover:scale-110 z-50"
          aria-label="Ouvrir le chat"
        >
          <MessageCircle size={28} />
        </button>
      )}

      {/* Widget de chat */}
      {isOpen && (
        <div className={`fixed bottom-6 right-6 w-80 sm:w-96 bg-white rounded-lg shadow-2xl flex flex-col z-50 border border-gray-200 transition-all duration-300 ${
          isMinimized ? 'h-auto' : 'h-[500px]'
        }`}>
          {/* Header */}
          <div
            className="bg-[#1e3a5f] text-white px-4 py-3 rounded-t-lg flex items-center justify-between cursor-pointer"
            onClick={() => setIsMinimized(!isMinimized)}
          >
            <div className="flex items-center gap-2">
              <MessageCircle size={20} />
              <h3 className="font-semibold text-sm">Assistant 3FPT</h3>
            </div>
            <div className="flex items-center gap-1">
              {messages.length > 0 && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleClear();
                  }}
                  className="hover:bg-white/20 rounded p-1 transition-colors"
                  aria-label="Effacer la conversation"
                  title="Effacer"
                >
                  <RotateCcw size={16} />
                </button>
              )}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setIsMinimized(!isMinimized);
                }}
                className="hover:bg-white/20 rounded p-1 transition-colors"
                aria-label={isMinimized ? "Agrandir" : "Réduire"}
              >
                <Minus size={20} />
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setIsOpen(false);
                  setIsMinimized(false);
                }}
                className="hover:bg-white/20 rounded p-1 transition-colors"
                aria-label="Fermer le chat"
              >
                <X size={20} />
              </button>
            </div>
          </div>

          {/* Messages */}
          {!isMinimized && (
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50">
              {messages.length === 0 && (
                <div className="text-center text-gray-500 mt-4">
                  <MessageCircle size={40} className="mx-auto mb-3 text-gray-300" />
                  <p className="text-sm font-medium">Assistant Data 3FPT</p>
                  <p className="text-xs mt-1 text-gray-400">
                    Posez-moi une question sur les données
                  </p>

                  {/* Suggestions cliquables */}
                  <div className="mt-4 space-y-2">
                    {suggestions.map((s, i) => (
                      <button
                        key={i}
                        onClick={() => handleSend(s)}
                        className="block w-full text-left text-xs px-3 py-2 bg-white border border-gray-200 rounded-lg hover:bg-[#1e3a5f] hover:text-white transition-colors"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-lg px-3 py-2 ${
                      msg.role === 'user'
                        ? 'bg-[#1e3a5f] text-white'
                        : msg.isError
                          ? 'bg-red-50 border border-red-200 text-red-700'
                          : 'bg-white border border-gray-200 text-gray-800'
                    }`}
                  >
                    <p className="text-sm whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex justify-start">
                  <div className="bg-white border border-gray-200 rounded-lg px-4 py-2 flex items-center gap-2">
                    <Loader2 size={14} className="animate-spin text-[#1e3a5f]" />
                    <span className="text-xs text-gray-400">Analyse en cours...</span>
                  </div>
                </div>
              )}

              {/* Ancre pour auto-scroll */}
              <div ref={messagesEndRef} />
            </div>
          )}

          {/* Input */}
          {!isMinimized && (
            <div className="p-3 border-t border-gray-200 bg-white rounded-b-lg">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Posez votre question..."
                  disabled={loading}
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e3a5f] focus:border-transparent disabled:bg-gray-100 text-sm"
                />
                <button
                  onClick={() => handleSend()}
                  disabled={!message.trim() || loading}
                  className="bg-[#1e3a5f] hover:bg-[#2d5a8f] text-white rounded-lg px-3 py-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  aria-label="Envoyer"
                >
                  <Send size={16} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}