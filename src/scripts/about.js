class AboutManager {
  constructor() {
    this.aboutTab = null;
    this.aboutContent = null;
    this.isPanelOpen = false;
    this.init();
  }

  init() {
    this.createAboutPanel();
    this.bindEvents();
    this.bindSettingsCloseEvent();
  }

  createAboutPanel() {
    const settingsContainer = document.querySelector('.settings-container');
    if (!settingsContainer) return;

    const sidebar = settingsContainer.querySelector('.settings-sidebar');
    const content = settingsContainer.querySelector('.settings-content');

    if (!sidebar || !content) return;

    const aboutTab = document.createElement('button');
    aboutTab.className = 'about-tab';
    aboutTab.innerHTML = `<span>ПРО ПРОГРАМУ</span>`;
    sidebar.appendChild(aboutTab);

    const aboutContent = document.createElement('div');
    aboutContent.className = 'about-content';
    aboutContent.innerHTML = `
      <h3>SPOTS GAMING</h3>
      <div class="about-text">
        <div class="about-section">
          <h4>П'ятнашки або п'ятнадцять</h4>
          <p>Англійською буде 15 Puzzle - легендарна логічна головоломка, що була винайдена в 1874 році американським поштмейстером Ноєм Чепменом. Гра складається з квадратної рамки, заповненої пронумерованими квадратними плитками, де одна клітинка залишається порожньою для переміщення.</p>
        </div>
        
        <div class="about-section">
          <h4>Історія виникнення</h4>
          <p>У 1880-х роках п'ятнашки викликали справжню манію в Європі та Америці. Головоломка стала настільки популярною, що роботодавці забороняли працівникам приносити її на роботу через погіршення продуктивності роботи. Математик Семюель Лойд навіть оголосив грошову винагороду за розв'язання певної комбінації, яку пізніше довели як нерозв'язну.</p>
        </div>
      
        <div class="about-section">
          <h4>Математична цінність</h4>
          <p>Гра має важливе математичне значення. Доведено, що з усіх можливих комбінацій тільки половина є розв'язними. Це пов'язано з поняттям парності перестановок. П'ятнашки стали об'єктом серйозних математичних досліджень у теорії груп та комбінаториці.</p>
        </div>
        
        <div class="about-section">
          <h4>Spots - сучасна версія</h4>
          <p>Тут представлено класичний типовий екземпляр 2D гри п'ятнашки в жанрі головоломка у новорічній зимовій тематиці. Задача стоїть у тому, щоб за визначений час відновити порядок чисел на панелі. Дана гра буде цікава та підійде для користувачів будь-якого віку.</p>
        </div>

        <div class="about-section">
          <h4>Які особливості?</h4>
          <p><strong>Три рівні складності:</strong></p>
          <ul>
            <li><strong>- 3×3 (просто)</strong> - 8 фішок, варіант для старту.</li>
            <li><strong>- 4×4 (стандарт)</strong> - 15 фішок, іде за умовчанням.</li>
            <li><strong>- 5×5 (складно)</strong> - 24 фішки, вже для досвідчених.</li>
          </ul>
        </div>

        <div class="about-section">
          <h4>Режими гри</h4>
          <ul>
            <li><strong>На час</strong> - 5 хвилин на розв'язання головоломки. За 30 секунд до кінця з'являється попередження.</li>
            <li><strong>Без обмежень</strong> - тренуйтеся без таймера у власному темпі.</li>
          </ul>
        </div>

        <div class="about-section">
          <h4>Мета гри</h4>
          <p>Суть даної задачі - відновити порядок чисел від одного і до найбільшого значення зліва направо зверху вниз, залишивши порожню клітинку в правому нижньому куті.</p>
        </div>

        <div class="about-section">
          <h4>Керування</h4>
          <ul>
            <li><strong>На комп'ютері:</strong> потрібно навести курсор на комірку, затиснути ліву кнопку миші і перетягнути фішку.</li>
            <li><strong>На мобільному:</strong> треба затиснути пальцем клітинку і перетягувати.</li>
            <li>Рухати можна лише ті фішки, що знаходяться поруч з порожнім місцем.</li>
            <li>Зелений колір - можна поставити, червоний - заборонено.</li>
          </ul>
        </div>

        <div class="about-section">
          <h4>Аудіо-супровід</h4>
          <ul>
            <li>Фонова музика для головної та ігрової сцени.</li>
            <li>Звукові ефекти: кліки, переміщення фішок, перемога, поразка.</li>
            <li>Окреме налаштування гучності музики та звуків.</li>
            <li>Попереджувальний сигнал за 30 секунд до кінця часу.</li>
          </ul>
        </div>

        <div class="about-section">
          <h4>Графіка та оформлення</h4>
          <ul>
            <li>Векторний мультяшний зимовий стиль без зайвих компонентів декору.</li>
            <li>Анімовані відеофони: засніжений будинок з ялинкою та дідом морозом у головному меню, та ялинка в кімнаті з каміном і вікном у грі.</li>
            <li>Тематичні написи при перемозі та поразці на напівпрозорому темному склі.</li>
            <li>Салют з іконок при виграші та легка анімація дощу при поразці.</li>
            <li>Плавні анімації переходів та появи елементів.</li>
          </ul>
        </div>
        
        <div class="about-section">
          <h4>Тематика</h4>
          <p>Гра виконана в новорічно-зимовій стилістиці. Чудово підходить для відпочинку та тренування розуму в холодні зимові вечори. Нічого складного та зайвого, привабливий інтерфейс та зручне управління.</p>
        
        </div>

        <div class="about-section">
          <h4>Елементи інтерфейсу</h4>
          <ul>
            <li><strong>НОВА ГРА</strong> - кнопка, щоб почати грати.</li>
            <li><strong>Шестерня</strong> - налаштування, що доступні як у головному меню, так і під час гри.</li>
            <li><strong>ЗВУК</strong> - параметри, що дають можливість незалежно налаштувати звуки та музику.</li>
            <li><strong>ГЕЙМПЛЕЙ</strong> - вкладка, в якій можна увімкнути/вимкнути час гри.</li>
            <li><strong>ПІДКАЗКИ</strong> - налаштування покрокового огляду інтерфейсу та розумних підказок ходу фішок.</li>
            <li><strong>ПРАВИЛА ГРИ</strong> - розділ, який розповідає як треба грати.</li>
            <li><strong>ПРО ПРОГРАМУ</strong> - частина, де можна дізнатися що собою являє ця гра.</li>
            <li><strong>Стрілка</strong> - повернутися назад до головного меню з підтвердженням.</li>
            <li><strong>Перезапуск</strong> - розпочати нову гру з нуля.</li>
            <li><strong>Пауза/Плей</strong> - зупинити/продовжити гру в будь-який момент.</li>
            <li><strong>Таймер</strong> - відображає залишковий час (при увімкненому режимі).</li>
          </ul>
        </div>

        <div class="about-section">
          <h4>Інтерактивні підказки</h4>
          <p>У грі реалізована система розумних підказок у фірмовому зимовому стилі, яка допомагає як новачкам швидше освоїти керування, так і досвідченим гравцям вийти зі складної ситуації на полі:</p>
          <ul>
            <li><strong>Покроковий гід по інтерфейсу:</strong> плавно підсвічує елементи керування по черзі на тлі темного дзеркала. Між кроками можна вільно перемикатися кнопками «Назад» і «Далі» або закрити огляд у будь-який момент.</li>
            <li><strong>Розумні підказки фішок:</strong> якщо під час гри ви довго розмірковуєте над наступним кроком, система автоматично обчислює гарантовано правильний шлях до перемоги, підсвічує потрібну фішку, порожню клітинку та напрямок руху. Щойно ви ворухнете мишкою або затиснете фішку — підказка миттєво зникає.</li>
            <li><strong>Незалежне керування:</strong> кожен тип підказок можна окремо увімкнути або вимкнути у розділі «Налаштування → Підказки».</li>
          </ul>
        </div>

        <div class="about-section">
          <h4>Умови перемоги та поразки</h4>
          <p><strong>Перемога:</strong></p>
          <ul>
            <li>Всі числа розташовані по порядку.</li>
            <li>Порожня клітинка в правому нижньому куті.</li>
            <li>На темному прозорому склі з'являється вітальний напис із салютом з іконок.</li>
          </ul>
          <p><strong>Поразка:</strong></p>
          <ul>
            <li>Час вичерпано (якщо таймер увімкнений).</li>
            <li>На темному прозорому склі з'являється напис про поразку з анімацією дощу.</li>
            <li>Можна почати нову спробу.</li>
          </ul>
        </div>

        <div class="about-section">
          <h4>Збереження налаштувань</h4>
          <p>Всі ваші налаштування (гучність, складність, режим таймера) автоматично зберігаються в браузері та завантажуються при наступному запуску гри.</p>
        </div>

        <div class="about-section">
          <h4>Сумісність та вимоги</h4>
          <ul>
            <li>Потребує інтернет-підключення.</li>
            <li>Адаптивний дизайн для всіх пристроїв.</li>
            <li>Підтримка сенсорних екранів.</li>
            <li>Працює в усіх сучасних браузерах.</li>
          </ul>
        </div>

        <div class="about-section about-footer">
          <p>© 2025-2026 SPOTS GAME</p>
          <p>designed by <strong>voitsekhovskyi</strong></p>
        </div>
      </div>
    `;

    content.appendChild(aboutContent);

    this.aboutTab = aboutTab;
    this.aboutContent = aboutContent;
  }

  bindEvents() {
    if (!this.aboutTab) return;

    this.aboutTab.addEventListener('click', () => {
      this.toggleAboutPanel();
    });
  }

  bindSettingsCloseEvent() {
    const settingsClose = document.getElementById('settingsClose');

    if (settingsClose) {
      settingsClose.addEventListener('click', () => {
        this.closeAboutPanel();
      });
    }
  }

  toggleAboutPanel() {
    if (this.isPanelOpen) {
      this.closeAboutPanel();
    } else {
      this.closeAllPanels();
      this.showAboutPanel();
    }
  }

  closeAllPanels() {
    if (window.soundManager && window.soundManager.isSoundPanelOpen()) {
      window.soundManager.closeSoundPanel();
    }

    if (
      window.gameplayManager &&
      window.gameplayManager.isGameplayPanelOpen()
    ) {
      window.gameplayManager.closeGameplayPanel();
    }

    if (window.rulesManager && window.rulesManager.isRulesPanelOpen()) {
      window.rulesManager.closeRulesPanel();
    }

    const allContents = document.querySelectorAll('.settings-content > div');
    const allTabs = document.querySelectorAll('.settings-sidebar button');

    allContents.forEach((content) => content.classList.remove('active'));
    allTabs.forEach((tab) => tab.classList.remove('active'));
  }

  showAboutPanel() {
    const allContents = document.querySelectorAll('.settings-content > div');
    const allTabs = document.querySelectorAll('.settings-sidebar button');

    allContents.forEach((content) => content.classList.remove('active'));
    allTabs.forEach((tab) => tab.classList.remove('active'));

    this.aboutContent.classList.add('active');
    this.aboutTab.classList.add('active');
    this.isPanelOpen = true;
  }

  closeAboutPanel() {
    if (this.aboutContent) {
      this.aboutContent.classList.remove('active');
    }

    if (this.aboutTab) {
      this.aboutTab.classList.remove('active');
    }

    this.isPanelOpen = false;
  }

  isAboutPanelOpen() {
    return this.isPanelOpen;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => {
    window.aboutManager = new AboutManager();
  }, 100);
});

if (typeof module !== 'undefined' && module.exports) {
  module.exports = AboutManager;
}