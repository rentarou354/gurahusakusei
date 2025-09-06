/**
 * templateManager.js
 * グラフテンプレートの保存と読み込みを担当するモジュール
 */

const TemplateManager = (() => {
  // プライベート変数
  const STORAGE_KEY = 'graph_templates';
  let templates = [];
  
  /**
   * 初期化
   */
  const init = () => {
    // ローカルストレージからテンプレートを読み込む
    loadFromStorage();
  };
  
  /**
   * ローカルストレージからテンプレートを読み込む
   */
  const loadFromStorage = () => {
    try {
      const storedTemplates = localStorage.getItem(STORAGE_KEY);
      if (storedTemplates) {
        templates = JSON.parse(storedTemplates);
      }
    } catch (error) {
      console.error('テンプレートの読み込みに失敗しました:', error);
      templates = [];
    }
  };
  
  /**
   * ローカルストレージにテンプレートを保存する
   */
  const saveToStorage = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(templates));
    } catch (error) {
      console.error('テンプレートの保存に失敗しました:', error);
    }
  };
  
  /**
   * テンプレートを追加する
   * @param {Object} template - テンプレートオブジェクト
   * @param {string} template.name - テンプレート名
   * @param {string} template.chartType - チャートタイプ
   * @param {Object} template.options - チャートオプション
   * @returns {number} - 追加されたテンプレートのID
   */
  const addTemplate = (template) => {
    // テンプレートにIDと作成日時を追加
    const newTemplate = {
      ...template,
      id: Date.now(),
      createdAt: new Date().toISOString()
    };
    
    templates.push(newTemplate);
    saveToStorage();
    
    return newTemplate.id;
  };
  
  /**
   * テンプレートを更新する
   * @param {number} id - 更新するテンプレートのID
   * @param {Object} template - 更新内容
   * @returns {boolean} - 更新が成功したかどうか
   */
  const updateTemplate = (id, template) => {
    const index = templates.findIndex(t => t.id === id);
    if (index === -1) return false;
    
    templates[index] = {
      ...templates[index],
      ...template,
      updatedAt: new Date().toISOString()
    };
    
    saveToStorage();
    return true;
  };
  
  /**
   * テンプレートを削除する
   * @param {number} id - 削除するテンプレートのID
   * @returns {boolean} - 削除が成功したかどうか
   */
  const deleteTemplate = (id) => {
    const index = templates.findIndex(t => t.id === id);
    if (index === -1) return false;
    
    templates.splice(index, 1);
    saveToStorage();
    return true;
  };
  
  /**
   * テンプレート一覧を取得する
   * @returns {Array} - テンプレート配列
   */
  const getTemplates = () => {
    return [...templates];
  };
  
  /**
   * テンプレートを取得する
   * @param {number} id - テンプレートID
   * @returns {Object|null} - テンプレートオブジェクト、または存在しない場合はnull
   */
  const getTemplate = (id) => {
    const template = templates.find(t => t.id === id);
    return template ? {...template} : null;
  };
  
  /**
   * テンプレート管理UIを作成する
   * @param {HTMLElement} container - UIを配置するコンテナ要素
   * @param {Function} onTemplateSelect - テンプレート選択時のコールバック
   */
  const createTemplateUI = (container, onTemplateSelect) => {
    // コンテナをクリア
    container.innerHTML = '';
    
    // テンプレート一覧コンテナ
    const templatesContainer = document.createElement('div');
    templatesContainer.className = 'templates-container mb-3';
    
    // タイトル
    const title = document.createElement('h5');
    title.className = 'mb-2';
    title.textContent = 'テンプレート';
    
    // テンプレート一覧
    const templatesList = document.createElement('div');
    templatesList.className = 'list-group mb-2';
    
    // テンプレートがない場合のメッセージ
    if (templates.length === 0) {
      const emptyMessage = document.createElement('div');
      emptyMessage.className = 'text-muted text-center p-2';
      emptyMessage.textContent = 'テンプレートはまだありません';
      templatesList.appendChild(emptyMessage);
    } else {
      // テンプレート一覧を表示
      templates.forEach(template => {
        const item = document.createElement('a');
        item.href = '#';
        item.className = 'list-group-item list-group-item-action d-flex justify-content-between align-items-center';
        
        const nameSpan = document.createElement('span');
        nameSpan.textContent = template.name;
        
        const buttonsContainer = document.createElement('div');
        
        // 削除ボタン
        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'btn btn-sm btn-outline-danger ms-2';
        deleteBtn.innerHTML = '&times;';
        deleteBtn.onclick = (e) => {
          e.preventDefault();
          e.stopPropagation();
          
          if (confirm(`テンプレート「${template.name}」を削除しますか？`)) {
            deleteTemplate(template.id);
            createTemplateUI(container, onTemplateSelect); // UIを再作成
          }
        };
        
        buttonsContainer.appendChild(deleteBtn);
        item.appendChild(nameSpan);
        item.appendChild(buttonsContainer);
        
        // テンプレート選択時の処理
        item.onclick = (e) => {
          e.preventDefault();
          if (typeof onTemplateSelect === 'function') {
            onTemplateSelect(template);
          }
        };
        
        templatesList.appendChild(item);
      });
    }
    
    // 新規テンプレート保存フォーム
    const saveForm = document.createElement('div');
    saveForm.className = 'save-template-form mt-3';
    
    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.className = 'form-control form-control-sm mb-2';
    nameInput.placeholder = '新しいテンプレート名';
    
    const saveButton = document.createElement('button');
    saveButton.className = 'btn btn-sm btn-primary';
    saveButton.textContent = '現在の設定をテンプレートとして保存';
    saveButton.onclick = () => {
      const name = nameInput.value.trim();
      if (!name) {
        alert('テンプレート名を入力してください');
        return;
      }
      
      // 現在のグラフ設定を取得するコールバック（onSaveTemplate）を呼び出す
      if (window.Main && typeof window.Main.getCurrentGraphSettings === 'function') {
        const settings = window.Main.getCurrentGraphSettings();
        if (settings) {
          addTemplate({
            name,
            ...settings
          });
          
          nameInput.value = '';
          createTemplateUI(container, onTemplateSelect); // UIを再作成
        }
      }
    };
    
    saveForm.appendChild(nameInput);
    saveForm.appendChild(saveButton);
    
    // 要素を組み立て
    templatesContainer.appendChild(title);
    templatesContainer.appendChild(templatesList);
    templatesContainer.appendChild(saveForm);
    
    container.appendChild(templatesContainer);
  };
  
  // パブリックAPI
  return {
    init,
    addTemplate,
    updateTemplate,
    deleteTemplate,
    getTemplates,
    getTemplate,
    createTemplateUI
  };
})();
