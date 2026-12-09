import { useLayoutEffect, useRef } from 'react';
import { useSettings } from '../settings/useSettings';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface SettingToggleProps {
  id: string;
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

function SettingToggle({ id, label, hint, checked, onChange }: SettingToggleProps) {
  return (
    <div className="storybook-setting-row">
      <div>
        <label htmlFor={id}>{label}</label>
        {hint && <p id={`${id}-hint`} className="storybook-setting-hint">{hint}</p>}
      </div>
      <div className="storybook-switch">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          aria-describedby={hint ? `${id}-hint` : undefined}
          onChange={event => onChange(event.target.checked)}
        />
        <span aria-hidden="true" className="storybook-switch-track">
          <i />
          {checked ? 'On' : 'Off'}
        </span>
      </div>
    </div>
  );
}

function SettingsDialog({ onClose }: Pick<SettingsModalProps, 'onClose'>) {
  const [settings, updateSettings, resetSettings] = useSettings();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const opener = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      id="settings-modal"
      className="storybook-settings"
      aria-labelledby="settings-title"
      onKeyDown={event => {
        // These keys belong to the dialog while it is open, including during a capture.
        if (event.key === 'Escape' || event.key === ' ') event.stopPropagation();
      }}
      onCancel={event => {
        event.preventDefault();
        onClose();
      }}
    >
      <header className="storybook-settings-heading">
        <h2 id="settings-title">Settings</h2>
        <button id="close-settings-btn" type="button" aria-label="Close settings" onClick={onClose}>
          ×
        </button>
      </header>

      <div className="storybook-settings-body">
        <div className="storybook-settings-column">
          <SettingToggle id="anim-enabled-toggle" label="Battle Animations" checked={settings.animationEnabled}
            onChange={animationEnabled => updateSettings({ animationEnabled })} />
          <fieldset disabled={!settings.animationEnabled} className="storybook-setting-speed">
            <legend>Animation speed</legend>
            <div>
              {(['normal', 'fast', 'instant'] as const).map(mode => (
                <button
                  key={mode}
                  id={`mode-btn-${mode}`}
                  type="button"
                  aria-pressed={settings.animationMode === mode}
                  onClick={() => updateSettings({ animationMode: mode })}
                >
                  {mode}
                </button>
              ))}
            </div>
          </fieldset>
          <div className="storybook-setting-presentation">
            <label htmlFor="attack-presentation">Capture presentation</label>
            <select
              id="attack-presentation"
              value={settings.attackPresentation}
              onChange={event => updateSettings({ attackPresentation: event.target.value === 'arena' ? 'arena' : 'board' })}
            >
              <option value="board">Foreground over board</option>
              <option value="arena">Painted arena (comparison)</option>
            </select>
          </div>
        </div>

        <div className="storybook-settings-column">
          <SettingToggle id="reduced-motion-toggle" label="Reduced Motion" checked={settings.reducedMotion}
            hint="Gentle fades and less shake" onChange={reducedMotion => updateSettings({ reducedMotion })} />
          <SettingToggle id="mute-toggle" label="Mute Sound" checked={settings.mute}
            onChange={mute => updateSettings({ mute })} />
          <div className="storybook-setting-volume">
            <div>
              <label htmlFor="volume-slider">Volume</label>
              <span aria-hidden="true">{Math.round(settings.volume * 100)}%</span>
            </div>
            <input
              id="volume-slider"
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={settings.volume}
              aria-valuetext={`${Math.round(settings.volume * 100)}%`}
              disabled={settings.mute}
              onChange={event => updateSettings({ volume: event.target.valueAsNumber })}
            />
          </div>
        </div>
      </div>

      <footer className="storybook-settings-actions">
        <button id="reset-settings-btn" type="button" onClick={resetSettings}>Reset Defaults</button>
        <button id="save-settings-btn" type="button" className="storybook-button storybook-primary" onClick={onClose}>Done</button>
      </footer>
    </dialog>
  );
}

export function SettingsModal({ isOpen, onClose }: SettingsModalProps) {
  return isOpen ? <SettingsDialog onClose={onClose} /> : null;
}
