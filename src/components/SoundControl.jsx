import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Volume2, VolumeX, Volume1, X, Speaker, Play } from 'lucide-react';
import { 
  getSoundEnabled, setSoundEnabled, 
  getSoundType, setSoundType, 
  getVolume, setVolume,
  getSoundTypes, getSoundLabels,
  playPageSound 
} from '../utils/soundPlayer';

const SoundControl = ({ isOpen, onClose, position = 'top' }) => {
  const [enabled, setEnabled] = useState(getSoundEnabled());
  const [soundType, setLocalSoundType] = useState(getSoundType());
  const [volume, setLocalVolume] = useState(getVolume());

  useEffect(() => {
    setEnabled(getSoundEnabled());
    setLocalSoundType(getSoundType());
    setLocalVolume(getVolume());
  }, [isOpen]);

  const handleToggleEnabled = () => {
    const newEnabled = !enabled;
    setEnabled(newEnabled);
    setSoundEnabled(newEnabled);
  };

  const handleSoundTypeChange = (type) => {
    setLocalSoundType(type);
    setSoundType(type);
    playPageSound();
  };

  const handleVolumeChange = (e) => {
    const newVolume = parseFloat(e.target.value);
    setLocalVolume(newVolume);
    setVolume(newVolume);
  };

  const soundTypes = getSoundTypes();
  const soundLabels = getSoundLabels();

  if (!isOpen) return null;

  const positionClasses = position === 'top' 
    ? 'top-16 left-4 right-4' 
    : 'fixed bottom-0 left-0 right-0';

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: position === 'top' ? -20 : 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: position === 'top' ? -20 : 20 }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className={`fixed z-50 ${positionClasses} bg-gray-800/95 backdrop-blur-sm rounded-2xl p-4 shadow-2xl`}
      >
        <div className="max-w-md mx-auto">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              {enabled ? (
                volume > 0.5 ? (
                  <Volume2 size={20} className="text-primary" />
                ) : (
                  <Volume1 size={20} className="text-primary" />
                )
              ) : (
                <VolumeX size={20} className="text-gray-400" />
              )}
              <h3 className="text-white font-bold">翻页音效</h3>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-white transition-colors"
            >
              <X size={20} />
            </button>
          </div>

          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={handleToggleEnabled}
            className={`w-full p-4 rounded-xl flex items-center gap-3 mb-4 transition-colors ${
              enabled 
                ? 'bg-primary text-white' 
                : 'bg-gray-700 text-gray-300'
            }`}
          >
            {enabled ? <Volume2 size={24} /> : <VolumeX size={24} />}
            <span className="flex-1 text-left font-medium">
              {enabled ? '音效已开启' : '音效已关闭'}
            </span>
            <div className={`w-12 h-6 rounded-full transition-colors ${
              enabled ? 'bg-white/30' : 'bg-gray-600'
            }`}>
              <motion.div
                animate={{ x: enabled ? 24 : 0 }}
                className={`w-6 h-6 bg-white rounded-full shadow`}
              />
            </div>
          </motion.button>

          {enabled && (
            <>
              <div className="mb-4">
                <div className="flex items-center gap-3 mb-3">
                  <Speaker size={18} className="text-gray-400" />
                  <span className="text-gray-300 text-sm">音量</span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => {
                      const newVol = Math.max(0, volume - 0.1);
                      setLocalVolume(newVol);
                      setVolume(newVol);
                    }}
                    className="p-2 text-gray-400 hover:text-white transition-colors"
                  >
                    <VolumeX size={18} />
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.1}
                    value={volume}
                    onChange={handleVolumeChange}
                    className="flex-1 h-2 bg-gray-600 rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-5 [&::-webkit-slider-thumb]:h-5 [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:rounded-full"
                  />
                  <button
                    onClick={() => {
                      const newVol = Math.min(1, volume + 0.1);
                      setLocalVolume(newVol);
                      setVolume(newVol);
                    }}
                    className="p-2 text-gray-400 hover:text-white transition-colors"
                  >
                    <Volume2 size={18} />
                  </button>
                </div>
              </div>

              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Play size={18} className="text-gray-400" />
                  <span className="text-gray-300 text-sm">音效类型</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {soundTypes.map((type) => (
                    <motion.button
                      key={type}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => handleSoundTypeChange(type)}
                      className={`p-3 rounded-xl text-sm font-medium transition-colors ${
                        soundType === type
                          ? 'bg-primary text-white'
                          : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                      }`}
                    >
                      {soundLabels[type]}
                    </motion.button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

export default SoundControl;
