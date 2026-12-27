import {
  DEFAULT_SETTINGS,
  type ComfortSettings,
  type CameraMode,
  type QualityLevel,
} from './SettingsStore';

function element<T extends HTMLElement>(id: string): T {
  const found = document.getElementById(id);
  if (!found) throw new Error(`Missing settings element: #${id}`);
  return found as T;
}

export class SettingsPanel {
  private readonly root = element<HTMLDivElement>('settings-screen');
  private readonly fov = element<HTMLInputElement>('settings-fov');
  private readonly fovValue = element<HTMLSpanElement>('settings-fov-value');
  private readonly cameraMode = element<HTMLSelectElement>('settings-camera-mode');
  private readonly sensitivity = element<HTMLInputElement>('settings-sensitivity');
  private readonly sensitivityValue = element<HTMLSpanElement>('settings-sensitivity-value');
  private readonly bob = element<HTMLInputElement>('settings-bob');
  private readonly bobValue = element<HTMLSpanElement>('settings-bob-value');
  private readonly shake = element<HTMLInputElement>('settings-shake');
  private readonly shakeValue = element<HTMLSpanElement>('settings-shake-value');
  private readonly quality = element<HTMLSelectElement>('settings-quality');
  private readonly hideWeapon = element<HTMLInputElement>('settings-hide-weapon');
  private readonly invertY = element<HTMLInputElement>('settings-invert-y');
  private readonly showPerf = element<HTMLInputElement>('settings-show-perf');
  private readonly showKeyHints = element<HTMLInputElement>('settings-show-key-hints');
  private readonly masterVolume = element<HTMLInputElement>('settings-master-volume');
  private readonly masterVolumeValue = element<HTMLSpanElement>('settings-master-volume-value');
  private readonly sfxVolume = element<HTMLInputElement>('settings-sfx-volume');
  private readonly sfxVolumeValue = element<HTMLSpanElement>('settings-sfx-volume-value');
  private readonly musicVolume = element<HTMLInputElement>('settings-music-volume');
  private readonly musicVolumeValue = element<HTMLSpanElement>('settings-music-volume-value');
  private readonly keyQ = element<HTMLSelectElement>('settings-key-q');
  private readonly keyF = element<HTMLSelectElement>('settings-key-f');
  private readonly keyE = element<HTMLSelectElement>('settings-key-e');
  private readonly keyR = element<HTMLSelectElement>('settings-key-r');
  private readonly keyJump = element<HTMLSelectElement>('settings-key-jump');
  private readonly closeButton = element<HTMLButtonElement>('settings-close');
  private readonly resetButton = element<HTMLButtonElement>('settings-reset');
  private readonly tabButtons: HTMLButtonElement[];
  private readonly tabPanes: HTMLElement[];

  private settings: ComfortSettings;

  constructor(
    settings: ComfortSettings,
    private readonly onChange: (settings: ComfortSettings) => void,
    private readonly onClose: () => void,
  ) {
    this.settings = { ...settings };
    this.tabButtons = Array.from(
      this.root.querySelectorAll<HTMLButtonElement>('[data-settings-tab]'),
    );
    this.tabPanes = Array.from(
      this.root.querySelectorAll<HTMLElement>('[data-settings-pane]'),
    );

    this.tabButtons.forEach((button) => {
      button.addEventListener('click', () => {
        const target = button.dataset.settingsTab;
        if (target) this.selectTab(target);
      });
    });

    this.fov.addEventListener('input', () => {
      this.update({ fov: Number(this.fov.value) });
    });
    this.cameraMode.addEventListener('change', () => {
      this.update({ cameraMode: this.cameraMode.value as CameraMode });
    });
    this.sensitivity.addEventListener('input', () => {
      this.update({ sensitivity: Number(this.sensitivity.value) / 100 });
    });
    this.bob.addEventListener('input', () => {
      this.update({ viewmodelBob: Number(this.bob.value) });
    });
    this.shake.addEventListener('input', () => {
      this.update({ screenShake: Number(this.shake.value) });
    });
    this.quality.addEventListener('change', () => {
      this.update({ quality: this.quality.value as QualityLevel });
    });
    this.hideWeapon.addEventListener('change', () => {
      this.update({ hideWeapon: this.hideWeapon.checked });
    });
    this.invertY.addEventListener('change', () => {
      this.update({ invertY: this.invertY.checked });
    });
    this.showPerf.addEventListener('change', () => {
      this.update({ showPerf: this.showPerf.checked });
    });
    this.showKeyHints.addEventListener('change', () => {
      this.update({ showKeyHints: this.showKeyHints.checked });
    });
    this.masterVolume.addEventListener('input', () => {
      this.update({ masterVolume: Number(this.masterVolume.value) });
    });
    this.sfxVolume.addEventListener('input', () => {
      this.update({ sfxVolume: Number(this.sfxVolume.value) });
    });
    this.musicVolume.addEventListener('input', () => {
      this.update({ musicVolume: Number(this.musicVolume.value) });
    });
    this.keyQ.addEventListener('change', () => {
      this.update({ keyQ: this.keyQ.value });
    });
    this.keyF.addEventListener('change', () => {
      this.update({ keyF: this.keyF.value });
    });
    this.keyE.addEventListener('change', () => {
      this.update({ keyE: this.keyE.value });
    });
    this.keyR.addEventListener('change', () => {
      this.update({ keyR: this.keyR.value });
    });
    this.keyJump.addEventListener('change', () => {
      this.update({ keyJump: this.keyJump.value });
    });

    this.resetButton.addEventListener('click', () => {
      this.settings = { ...DEFAULT_SETTINGS };
      this.sync();
      this.onChange({ ...this.settings });
    });
    this.closeButton.addEventListener('click', () => {
      this.hide();
      this.onClose();
    });
  }

  selectTab(tabId: string): void {
    this.tabButtons.forEach((button) => {
      const active = button.dataset.settingsTab === tabId;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', String(active));
    });
    this.tabPanes.forEach((pane) => {
      pane.classList.toggle('is-active', pane.dataset.settingsPane === tabId);
    });
  }

  show(settings: ComfortSettings = this.settings): void {
    this.settings = { ...settings };
    this.sync();
    this.root.classList.remove('hidden');
  }

  hide(): void {
    this.root.classList.add('hidden');
  }

  get isOpen(): boolean {
    return !this.root.classList.contains('hidden');
  }

  private update(patch: Partial<ComfortSettings>): void {
    this.settings = { ...this.settings, ...patch };
    this.sync();
    this.onChange({ ...this.settings });
  }

  private sync(): void {
    this.setRange(this.fov, this.settings.fov);
    this.fovValue.textContent = `${Math.round(this.settings.fov)}°`;
    this.cameraMode.value = this.settings.cameraMode;
    this.setRange(this.sensitivity, Math.round(this.settings.sensitivity * 100));
    this.sensitivityValue.textContent = `${this.settings.sensitivity.toFixed(2)}×`;
    this.setRange(this.bob, this.settings.viewmodelBob);
    this.bobValue.textContent = `${Math.round(this.settings.viewmodelBob)}%`;
    this.setRange(this.shake, this.settings.screenShake);
    this.shakeValue.textContent = `${Math.round(this.settings.screenShake)}%`;
    this.quality.value = this.settings.quality;
    this.hideWeapon.checked = this.settings.hideWeapon;
    this.invertY.checked = this.settings.invertY;
    this.showPerf.checked = this.settings.showPerf;
    this.showKeyHints.checked = this.settings.showKeyHints;
    this.setRange(this.masterVolume, this.settings.masterVolume);
    this.masterVolumeValue.textContent = `${Math.round(this.settings.masterVolume)}%`;
    this.setRange(this.sfxVolume, this.settings.sfxVolume);
    this.sfxVolumeValue.textContent = `${Math.round(this.settings.sfxVolume)}%`;
    this.setRange(this.musicVolume, this.settings.musicVolume);
    this.musicVolumeValue.textContent = `${Math.round(this.settings.musicVolume)}%`;
    this.keyQ.value = this.settings.keyQ;
    this.keyF.value = this.settings.keyF;
    this.keyE.value = this.settings.keyE;
    this.keyR.value = this.settings.keyR;
    this.keyJump.value = this.settings.keyJump;
  }

  private setRange(input: HTMLInputElement, value: number): void {
    input.value = String(value);
    const min = Number(input.min || 0);
    const max = Number(input.max || 100);
    const pct = max > min ? ((value - min) / (max - min)) * 100 : 0;
    input.style.setProperty('--pct', `${Math.max(0, Math.min(100, pct)).toFixed(1)}%`);
  }
}
