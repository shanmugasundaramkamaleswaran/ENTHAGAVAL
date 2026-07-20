import { useState, useEffect } from 'react';
import { ArrowLeft, RotateCcw, Brain, CheckCircle, Award } from 'lucide-react';

const EMOJIS = ['🍎', '🍌', '🍒', '🍇', '🍉', '🍍'];

export default function MemoryGame({ onBackClick }) {
    const [cards, setCards] = useState([]);
    const [selectedIndices, setSelectedIndices] = useState([]);
    const [moves, setMoves] = useState(0);
    const [matchedPairsCount, setMatchedPairsCount] = useState(0);
    const [showCelebration, setShowCelebration] = useState(false);

    // Shuffle and set cards
    const initializeGame = () => {
        const doubled = [...EMOJIS, ...EMOJIS];
        // Fisher-Yates shuffle
        for (let i = doubled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [doubled[i], doubled[j]] = [doubled[j], doubled[i]];
        }

        const cardObjects = doubled.map((emoji, index) => ({
            id: index,
            emoji,
            isFlipped: false,
            isMatched: false
        }));

        setCards(cardObjects);
        setSelectedIndices([]);
        setMoves(0);
        setMatchedPairsCount(0);
        setShowCelebration(false);
    };

    useEffect(() => {
        initializeGame();
    }, []);

    const handleCardClick = (index) => {
        // Prevent actions if click matched or already flipped, or selecting third
        if (cards[index].isMatched || cards[index].isFlipped || selectedIndices.length >= 2) {
            return;
        }

        // Flip card
        const updatedCards = [...cards];
        updatedCards[index].isFlipped = true;
        setCards(updatedCards);

        const newSelected = [...selectedIndices, index];
        setSelectedIndices(newSelected);

        // If we flipped two cards
        if (newSelected.length === 2) {
            const [firstIdx, secondIdx] = newSelected;
            setMoves(prev => prev + 1);

            if (cards[firstIdx].emoji === cards[secondIdx].emoji) {
                // Emojis match!
                setTimeout(() => {
                    const matchedCards = [...cards];
                    matchedCards[firstIdx].isMatched = true;
                    matchedCards[secondIdx].isMatched = true;
                    setCards(matchedCards);
                    setSelectedIndices([]);

                    const newMatchedCount = matchedPairsCount + 1;
                    setMatchedPairsCount(newMatchedCount);

                    if (newMatchedCount === EMOJIS.length) {
                        setShowCelebration(true);
                    }
                }, 500);
            } else {
                // Emojis do not match, flip them back after a second
                setTimeout(() => {
                    const resetCards = [...cards];
                    resetCards[firstIdx].isFlipped = false;
                    resetCards[secondIdx].isFlipped = false;
                    setCards(resetCards);
                    setSelectedIndices([]);
                }, 1200);
            }
        }
    };

    return (
        <div className="fade-in" style={{ maxWidth: '800px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.5rem', alignItems: 'center' }}>

            {/* Game Header Navigation */}
            <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center', borderBottom: '2px solid var(--border-muted)', paddingBottom: '1rem' }}>
                <button className="btn btn-outline" style={{ padding: '0.5rem 1rem', fontSize: '1rem', borderRadius: '0.8rem' }} onClick={onBackClick}>
                    <ArrowLeft size={16} /> Returns to Dashboard
                </button>
                <span style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--primary-terracotta)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Brain size={20} /> Emojis Memory Game
                </span>
                <button className="btn btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: '1rem', borderRadius: '0.8rem' }} onClick={initializeGame}>
                    <RotateCcw size={16} /> Restart
                </button>
            </div>

            {/* Info Stats Bar */}
            <div style={{ display: 'flex', gap: '2rem', justifyContent: 'center', backgroundColor: 'var(--bg-white)', width: '100%', padding: '1rem', borderRadius: '1rem', border: '1px solid var(--border-muted)', boxShadow: 'var(--shadow-soft)' }}>
                <div style={{ fontSize: '1.15rem' }}><strong>Moves Used:</strong> <span style={{ color: 'var(--primary-terracotta)', fontSize: '1.3rem', fontWeight: 800 }}>{moves}</span></div>
                <div style={{ fontSize: '1.15rem' }}><strong>Pairs Matched:</strong> <span style={{ color: 'var(--primary-terracotta)', fontSize: '1.3rem', fontWeight: 800 }}>{matchedPairsCount} / 6</span></div>
            </div>

            {/* memory grid */}
            <div className="grid-container" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1.2rem', width: '100%', maxWidth: '600px', margin: '1rem 0' }}>
                {cards.map((card, index) => (
                    <div
                        key={card.id}
                        onClick={() => handleCardClick(index)}
                        style={{
                            position: 'relative',
                            aspectRatio: '1/1',
                            perspective: '1000px',
                            cursor: card.isMatched ? 'default' : 'pointer'
                        }}
                    >
                        {/* Inner card container for 3D flip effect */}
                        <div
                            style={{
                                width: '100%',
                                height: '100%',
                                position: 'relative',
                                transformStyle: 'preserve-3d',
                                transform: card.isFlipped || card.isMatched ? 'rotateY(180deg)' : 'rotateY(0deg)',
                                transition: 'transform 0.5s cubic-bezier(0.4, 0, 0.2, 1)',
                            }}
                        >
                            {/* Card Front face (hidden until flipped) */}
                            <div
                                style={{
                                    position: 'absolute',
                                    width: '100%',
                                    height: '100%',
                                    backfaceVisibility: 'hidden',
                                    backgroundColor: 'var(--primary-terracotta)',
                                    border: '3px solid var(--bg-white)',
                                    borderRadius: '1.2rem',
                                    display: 'flex',
                                    justifyContent: 'center',
                                    alignItems: 'center',
                                    boxShadow: '0 6px 12px rgba(68,51,34,0.15)',
                                    fontSize: '2.5rem',
                                    color: 'white',
                                    // Soft background pattern for card back
                                    background: 'radial-gradient(var(--primary-hover) 15%, transparent 16%) 0 0, radial-gradient(var(--primary-hover) 15%, transparent 16%) 8px 8px, var(--primary-terracotta)',
                                    backgroundSize: '16px 16px'
                                }}
                            >
                                ❓
                            </div>

                            {/* Card Back Face (shows actual card content) */}
                            <div
                                style={{
                                    position: 'absolute',
                                    width: '100%',
                                    height: '100%',
                                    backfaceVisibility: 'hidden',
                                    transform: 'rotateY(180deg)',
                                    backgroundColor: card.isMatched ? 'var(--accent-sage-light)' : 'var(--bg-white)',
                                    border: '3px solid',
                                    borderColor: card.isMatched ? 'var(--accent-sage)' : 'var(--border-muted)',
                                    borderRadius: '1.2rem',
                                    display: 'flex',
                                    justifyContent: 'center',
                                    alignItems: 'center',
                                    boxShadow: '0 6px 12px rgba(0,0,0,0.05)',
                                    fontSize: '3.5rem', // Large friendly visual size
                                    userSelect: 'none'
                                }}
                            >
                                {card.emoji}
                            </div>

                        </div>
                    </div>
                ))}
            </div>

            <div style={{ color: 'var(--accent-sage-dark)', fontSize: '0.95rem', fontStyle: 'italic', display: 'flex', alignItems: 'center', gap: '4px', backgroundColor: 'var(--accent-sage-light)', padding: '0.5rem 1rem', borderRadius: '8px' }}>
                🔍 Tip: Look closely and match cards with the same emoji! Flipping cards stimulates memory cells.
            </div>

            {/* Success overlay celebration modal */}
            {showCelebration && (
                <div style={{ position: 'fixed', left: 0, top: 0, width: '100%', height: '100%', backgroundColor: 'rgba(50, 40, 30, 0.6)', backdropFilter: 'blur(5px)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, padding: '1rem' }} className="fade-in">
                    <div className="card text-center fade-in" style={{ maxWidth: '500px', width: '100%', padding: '3rem', border: '5px solid var(--accent-sage)' }}>
                        <div style={{ display: 'inline-flex', justifyContent: 'center', alignItems: 'center', backgroundColor: 'var(--accent-sage-light)', color: 'var(--accent-sage-dark)', width: '80px', height: '80px', borderRadius: '50%', marginBottom: '1.5rem', animation: 'pulseSlow 2s infinite' }}>
                            <Award size={48} />
                        </div>

                        <h1 style={{ color: 'var(--accent-sage-dark)', fontSize: '2.5rem', marginBottom: '0.5rem' }}>You did it!</h1>
                        <h2 style={{ color: 'var(--text-dark)', fontSize: '1.5rem', marginBottom: '1.5rem', fontWeight: 'normal' }}>Keep up the great work! ✨</h2>

                        <div style={{ fontSize: '1.2rem', margin: '1rem 0 2rem 0', backgroundColor: 'var(--bg-cream)', padding: '1rem', borderRadius: '0.8rem', border: '1px solid var(--border-muted)' }}>
                            Total Moves Taken: <strong>{moves}</strong>
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                            <button className="btn btn-primary" style={{ width: '100%', fontSize: '1.3rem', padding: '1rem' }} onClick={initializeGame}>
                                Play Again
                            </button>
                            <button className="btn btn-outline" style={{ width: '100%' }} onClick={onBackClick}>
                                Back to My Dashboard
                            </button>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
}
