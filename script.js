import { getFlowData, setFlowData, subscribeFlowData } from './firebase.js';

let data = null;
let currentCompany = 'obraprime';
let currentMacroprocess = null;
let currentMacroprocessIndex = null;
let isReadOnlyMode = false;
let copiedMacroprocess = null;
let distributionChart = null;

// Elementos do DOM
const macroprocessGrid = document.getElementById('macroprocessGrid');
const flowView = document.getElementById('flowView');
const flowTitle = document.getElementById('flowTitle');
const stepsContainer = document.getElementById('stepsContainer');
const backBtn = document.getElementById('backBtn');
const newMacroprocessBtn = document.getElementById('newMacroprocessBtn');
const macroprocessModal = document.getElementById('macroprocessModal');
const macroprocessForm = document.getElementById('macroprocessForm');
const cancelMacroprocessBtn = document.getElementById('cancelMacroprocessBtn');
const macroprocessNameError = document.getElementById('macroprocessNameError');
const colorOptions = document.querySelectorAll('.color-option');
const selectedColorInput = document.getElementById('selectedColor');
const addStepBtn = document.getElementById('addStepBtn');
const stepModal = document.getElementById('stepModal');
const stepForm = document.getElementById('stepForm');
const stepModalTitle = document.getElementById('stepModalTitle');
const stepIndexInput = document.getElementById('stepIndex');
const stepPositionSelect = document.getElementById('stepPositionSelect');
const stepNameError = document.getElementById('stepNameError');
const stepTypeSelect = stepForm.querySelector('[name="stepType"]');
const conditionalFields = document.getElementById('conditionalFields');
const yesTargetSelect = document.getElementById('yesTargetSelect');
const hasRiskCheckbox = stepForm.querySelector('[name="hasRisk"]');
const riskFields = document.getElementById('riskFields');
const cancelStepBtn = document.getElementById('cancelStepBtn');
const themeToggleBtn = document.getElementById('themeToggleBtn');
const shareBtn = document.getElementById('shareBtn');
const shareSection = document.getElementById('shareSection');
const shareLinkInput = document.getElementById('shareLink');
const copyLinkBtn = document.getElementById('copyLinkBtn');
const toast = document.getElementById('toast');
const exportCsvBtn = document.getElementById('exportCsvBtn');
const pasteBtn = document.getElementById('pasteMacroprocessBtn');

// Elementos do sistema de relatórios
const reportsBtn = document.getElementById('reportsBtn');
const reportsModal = document.getElementById('reportsModal');
const reportCompanySelect = document.getElementById('reportCompanySelect');
const tagsDisplay = document.getElementById('tagsDisplay');
const responsibleInput = document.getElementById('responsibleInput');
const tagsSuggestions = document.getElementById('tagsSuggestions');
const tagsList = document.getElementById('tagsList');
const reportInfo = document.getElementById('reportInfo');
const reportSummary = document.getElementById('reportSummary');
const generateReportBtn = document.getElementById('generateReportBtn');
const cancelReportBtn = document.getElementById('cancelReportBtn');

// Elementos do sistema de gráficos
const chartsBtn = document.getElementById('chartsBtn');
const chartsModal = document.getElementById('chartsModal');
const chartCompanySelect = document.getElementById('chartCompanySelect');
const chartResponsibleSelect = document.getElementById('chartResponsibleSelect');
const distributionChartCanvas = document.getElementById('distributionChart');
const chartInfo = document.getElementById('chartInfo');
const chartSummary = document.getElementById('chartSummary');
const cancelChartBtn = document.getElementById('cancelChartBtn');
const exportChartBtn = document.getElementById('exportChartBtn');

// Variáveis para o sistema de tags
let selectedTags = new Set();
let availableTags = new Set();

// Funções de UI
const showModal = (modal) => {
  modal.style.display = 'block';
  setTimeout(() => modal.classList.add('show'), 10);
};

const hideModal = (modal) => {
  modal.classList.remove('show');
  setTimeout(() => modal.style.display = 'none', 300);
};

const showToast = (message) => {
  toast.textContent = message;
  toast.classList.add('show');
  setTimeout(() => {
    toast.classList.remove('show');
  }, 3000);
};

// Atualiza visibilidade do botão colar
const updatePasteButtonVisibility = () => {
  if (pasteBtn) {
    if (copiedMacroprocess && !isReadOnlyMode) {
      pasteBtn.style.display = '';
      pasteBtn.classList.add('pulse-animation');
    } else {
      pasteBtn.style.display = 'none';
      pasteBtn.classList.remove('pulse-animation');
    }
  }
};

// Inicializa dados do Firestore e sincroniza em tempo real
async function initData() {
  try {
    const firebaseData = await getFlowData();
    
    if (!firebaseData || !firebaseData.data) {
      data = {
        obraprime: { macroprocesses: [] },
        qualis: { macroprocesses: [] }
      };
      await setFlowData(data);
      console.log('Dados iniciais criados');
    } else {
      data = firebaseData.data;
      console.log('Dados carregados do Firebase');
    }
    
    subscribeFlowData((newData) => {
      if (newData) {
        data = newData;
        renderMacroprocesses();
        if (currentMacroprocessIndex !== null && data[currentCompany].macroprocesses[currentMacroprocessIndex]) {
          currentMacroprocess = data[currentCompany].macroprocesses[currentMacroprocessIndex];
          renderFlow();
        }
      }
    });
    
    renderMacroprocesses();
  } catch (error) {
    console.error('Erro na inicialização:', error);
    data = {
      obraprime: { macroprocesses: [] },
      qualis: { macroprocesses: [] }
    };
    renderMacroprocesses();
    showToast('Usando dados locais (modo offline)');
  }
}

const saveData = async () => {
  try {
    await setFlowData(data);
  } catch (error) {
    console.error('Erro ao salvar dados:', error);
    showToast('Erro ao salvar dados');
  }
};

// Renderização do Grid de Macroprocessos
const renderMacroprocesses = () => {
  if (!data || !data[currentCompany]) return;
  
  macroprocessGrid.innerHTML = '';
  const macroprocesses = data[currentCompany].macroprocesses || [];
  
  macroprocesses.forEach((mp, index) => {
    const card = document.createElement('div');
    card.className = 'macroprocess-card';
    card.style.backgroundColor = mp.color || '#3b82f6';
    card.innerHTML = `
      <h3>${mp.name}</h3>
      <p>${mp.description || ''}</p>
      <div class="card-actions">
        <button class="btn-icon view-btn" data-index="${index}">Ver Fluxo</button>
        <button class="btn-icon edit-btn" data-index="${index}">Editar</button>
        <button class="btn-icon copy-btn" data-index="${index}">Copiar</button>
        <button class="btn-icon delete-btn" data-index="${index}">Excluir</button>
      </div>
    `;
    macroprocessGrid.appendChild(card);
  });
  
  const newCard = document.createElement('div');
  newCard.className = 'macroprocess-card new-macroprocess-card';
  newCard.innerHTML = `
    <span>➕</span>
    <h3>Novo Macroprocesso</h3>
  `;
  newCard.addEventListener('click', () => {
    if (isReadOnlyMode) return;
    macroprocessForm.reset();
    macroprocessModal.dataset.editIndex = '';
    stepNameError.style.display = 'none';
    macroprocessNameError.style.display = 'none';
    document.getElementById('macroprocessModalTitle').textContent = '➕ Novo Macroprocesso';
    document.getElementById('macroprocessSubmitBtn').textContent = 'Criar Macroprocesso';
    showModal(macroprocessModal);
  });
  macroprocessGrid.appendChild(newCard);

  attachEventListeners();
  setReadOnlyMode();
  updatePasteButtonVisibility();
};

// Renderização do Fluxo
const renderFlow = () => {
  if (currentMacroprocessIndex === null) return;
  currentMacroprocess = data[currentCompany].macroprocesses[currentMacroprocessIndex];
  if (!currentMacroprocess) return;

  flowTitle.textContent = currentMacroprocess.name;
  stepsContainer.innerHTML = '';

  const steps = currentMacroprocess.steps || [];
  steps.forEach((step, index) => {
    const stepDiv = document.createElement('div');
    stepDiv.className = `step-card ${step.type}-step ${step.hasRisk ? 'risk-step' : ''}`;
    stepDiv.dataset.index = index;
    
    let riskBtn = '';
    if (step.hasRisk) {
      riskBtn = `<button class="btn btn-warning check-risk-btn" data-index="${index}">⚠️ Checar riscos</button>`;
    }
    
    // Processar responsáveis como tags
    const responsibles = step.responsible ? step.responsible.split(',').map(r => r.trim()).filter(r => r) : [];
    const responsibleTags = responsibles.map(r => `<span class="responsible-tag">${r}</span>`).join('');
    
    const stepHtml = `
      <div class="step-header">
        <h4>${index + 1}. ${step.name}</h4>
        <div class="step-actions">
          <button class="btn btn-secondary edit-step-btn" data-index="${index}">Editar</button>
          ${riskBtn}
        </div>
      </div>
      ${responsibleTags ? `<p><strong>Responsáveis:</strong> ${responsibleTags}</p>` : ''}
      ${step.sector ? `<p><strong>Setor:</strong> ${step.sector}</p>` : ''}
      ${step.description ? `<p>${step.description}</p>` : ''}
      ${step.type === 'conditional' ? `
        <div class="conditional-block">
          ${step.conditionalName ? `<div class='conditional-title'><strong>${step.conditionalName}</strong></div>` : ''}
          <div class="conditional-buttons">
            <button class="btn-conditional yes-btn" data-target="${step.yesTarget === 'next' ? 'next' : step.yesTarget}" data-index="${index}">Sim</button>
            <button class="btn-conditional no-btn" data-message="${step.noMessage}" data-index="${index}">Não</button>
          </div>
          <div class="conditional-message" data-index="${index}" style="display:none;"></div>
        </div>
      ` : ''}
      ${step.hasRisk ? `
        <div class="risk-info" data-index="${index}" style="display:none;">
          <strong>Risco:</strong>
          <p>${step.riskDescription}</p>
          <strong>Medidas de Controle:</strong>
          <p>${step.riskControl}</p>
        </div>
      ` : ''}
    `;
    stepDiv.innerHTML = stepHtml;
    stepsContainer.appendChild(stepDiv);
  });

  attachStepEventListeners();
  setReadOnlyMode();
};

// Event Listeners
const attachEventListeners = () => {
  document.querySelectorAll('.view-btn').forEach(btn => {
    btn.onclick = (e) => {
      const index = parseInt(e.target.dataset.index);
      currentMacroprocessIndex = index;
      currentMacroprocess = data[currentCompany].macroprocesses[index];
      showFlowView();
    };
  });
  
  document.querySelectorAll('.edit-btn').forEach(btn => {
    btn.onclick = (e) => {
      if (isReadOnlyMode) return;
      const index = e.target.dataset.index;
      const mp = data[currentCompany].macroprocesses[index];
      macroprocessForm.querySelector('[name="macroprocessName"]').value = mp.name;
      macroprocessForm.querySelector('[name="macroprocessDescription"]').value = mp.description || '';
      selectedColorInput.value = mp.color || '#3b82f6';
      colorOptions.forEach(opt => opt.classList.remove('active'));
      document.querySelector(`.color-option[data-color="${mp.color}"]`)?.classList.add('active');
      macroprocessModal.dataset.editIndex = index;
      document.getElementById('macroprocessModalTitle').textContent = '✏️ Editar Macroprocesso';
      document.getElementById('macroprocessSubmitBtn').textContent = 'Salvar';
      showModal(macroprocessModal);
    };
  });

  document.querySelectorAll('.copy-btn').forEach(btn => {
    btn.onclick = (e) => {
      if (isReadOnlyMode) return;
      const index = parseInt(e.target.dataset.index);
      const mp = data[currentCompany].macroprocesses[index];
      
      // Cria uma cópia profunda do macroprocesso
      copiedMacroprocess = JSON.parse(JSON.stringify(mp));
      
      showToast(`Macroprocesso "${mp.name}" copiado!`);
      updatePasteButtonVisibility();
    };
  });

  document.querySelectorAll('.delete-btn').forEach(btn => {
    btn.onclick = (e) => {
      if (isReadOnlyMode) return;
      const index = e.target.dataset.index;
      if (confirm('Tem certeza que deseja excluir este macroprocesso?')) {
        data[currentCompany].macroprocesses.splice(index, 1);
        saveData();
        renderMacroprocesses();
      }
    };
  });
};

const attachStepEventListeners = () => {
  document.querySelectorAll('.edit-step-btn').forEach(btn => {
    btn.onclick = (e) => {
      if (isReadOnlyMode) return;
      const index = parseInt(e.target.closest('.step-card').dataset.index);
      const step = currentMacroprocess.steps[index];
      stepModalTitle.textContent = 'Editar Etapa';
      stepIndexInput.value = index;
      stepForm.querySelector('[name="stepName"]').value = step.name;
      stepForm.querySelector('[name="responsible"]').value = step.responsible || '';
      stepForm.querySelector('[name="sector"]').value = step.sector || '';
      stepForm.querySelector('[name="description"]').value = step.description || '';
      stepForm.querySelector('[name="stepType"]').value = step.type;
      stepForm.querySelector('[name="hasRisk"]').checked = step.hasRisk || false;
      
      renderStepPositionOptions();
      stepPositionSelect.value = index;
      
      conditionalFields.style.display = step.type === 'conditional' ? 'block' : 'none';
      if (step.type === 'conditional') {
        renderConditionalOptions();
        yesTargetSelect.value = step.yesTarget || 'next';
        stepForm.querySelector('[name="noMessage"]').value = step.noMessage || '';
        stepForm.querySelector('[name="conditionalName"]').value = step.conditionalName || '';
      }
      
      riskFields.style.display = step.hasRisk ? 'block' : 'none';
      if (step.hasRisk) {
        stepForm.querySelector('[name="riskDescription"]').value = step.riskDescription || '';
        stepForm.querySelector('[name="riskControl"]').value = step.riskControl || '';
      }
      
      let delBtn = document.getElementById('deleteStepBtnForm');
      if (!delBtn) {
        delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.id = 'deleteStepBtnForm';
        delBtn.className = 'btn btn-danger';
        delBtn.style = 'margin-top:20px; width:100%';
        delBtn.textContent = 'Excluir Etapa';
        delBtn.onclick = () => {
          if (confirm('Tem certeza que deseja excluir esta etapa?')) {
            data[currentCompany].macroprocesses[currentMacroprocessIndex].steps.splice(index, 1);
            saveData();
            hideModal(stepModal);
            renderFlow();
          }
        };
        stepForm.appendChild(delBtn);
      }
      showModal(stepModal);
    };
  });

  document.querySelectorAll('.yes-btn').forEach(btn => {
    btn.onclick = (e) => {
      document.querySelectorAll('.conditional-message').forEach(div => {
        div.style.display = 'none';
        div.textContent = '';
      });
      const target = e.target.dataset.target;
      if (target !== 'next') {
        const targetIndex = parseInt(target);
        if (targetIndex >= 0 && targetIndex < currentMacroprocess.steps.length) {
          scrollToStep(targetIndex);
        }
      }
    };
  });

  document.querySelectorAll('.no-btn').forEach(btn => {
    btn.onclick = (e) => {
      const index = e.target.closest('.step-card').dataset.index;
      const message = e.target.dataset.message;
      const messageDiv = stepsContainer.querySelector(`.conditional-message[data-index="${index}"]`);
      if (messageDiv.style.display === 'block') {
        messageDiv.style.display = 'none';
        messageDiv.textContent = '';
      } else {
        document.querySelectorAll('.conditional-message').forEach(div => {
          div.style.display = 'none';
          div.textContent = '';
        });
        if (message && message.trim() !== '') {
          messageDiv.textContent = message;
          messageDiv.style.display = 'block';
        }
      }
    };
  });

  document.querySelectorAll('.check-risk-btn').forEach(btn => {
    btn.onclick = (e) => {
      const index = e.target.dataset.index;
      const riskInfoDiv = stepsContainer.querySelector(`.risk-info[data-index="${index}"]`);
      if (riskInfoDiv.style.display === 'block') {
        riskInfoDiv.style.display = 'none';
      } else {
        riskInfoDiv.style.display = 'block';
      }
    };
  });
};

const scrollToStep = (index) => {
  const stepElement = stepsContainer.children[index];
  if (stepElement) {
    stepElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
    stepElement.classList.add('highlight');
    setTimeout(() => stepElement.classList.remove('highlight'), 2000);
  }
};

// Funções de UI
const showFlowView = () => {
  macroprocessGrid.style.display = 'none';
  flowView.style.display = 'block';
  shareSection.style.display = 'none';
  renderFlow();
};

const showMacroprocessGrid = () => {
  flowView.style.display = 'none';
  macroprocessGrid.style.display = 'grid';
  shareSection.style.display = 'none';
  currentMacroprocess = null;
  currentMacroprocessIndex = null;
  renderMacroprocesses();
};

const renderStepPositionOptions = () => {
  stepPositionSelect.innerHTML = '';
  const numSteps = currentMacroprocess ? currentMacroprocess.steps.length : 0;
  for (let i = 0; i <= numSteps; i++) {
    const option = document.createElement('option');
    option.value = i;
    option.textContent = `${i + 1}`;
    stepPositionSelect.appendChild(option);
  }
};

const renderConditionalOptions = () => {
  yesTargetSelect.innerHTML = '';
  currentMacroprocess.steps.forEach((step, index) => {
    const option = document.createElement('option');
    option.value = index;
    option.textContent = `Etapa ${index + 1}: ${step.name}`;
    yesTargetSelect.appendChild(option);
  });
};

// =============================================
// FUNÇÕES DE EXPORTAÇÃO CORRIGIDAS
// =============================================

const exportToCsv = () => {
  if (!currentMacroprocess || !currentMacroprocess.steps || currentMacroprocess.steps.length === 0) {
    showToast('Nenhuma etapa para exportar.');
    return;
  }

  const steps = currentMacroprocess.steps;
  
  let csvContent = '';
  const headers = [
    'Etapa',
    'Tipo',
    'Nome',
    'Responsável',
    'Setor',
    'Descrição',
    'Possui Risco?',
    'Descrição do Risco',
    'Medidas de Controle'
  ];
  
  csvContent += headers.join(';') + '\r\n';

  steps.forEach((step, index) => {
    const stepNumber = index + 1;
    const type = step.type === 'execution' ? 'Execução' :
                 step.type === 'conditional' ? 'Condicional' :
                 step.type === 'approval' ? 'Aprovação' : 'Acompanhamento';
    
    const row = [
      stepNumber,
      type,
      step.name,
      step.responsible || '',
      step.sector || '',
      step.description || '',
      step.hasRisk ? 'Sim' : 'Não',
      step.riskDescription || '',
      step.riskControl || ''
    ].map(field => `"${String(field || '').replace(/"/g, '""')}"`).join(';');

    csvContent += row + '\r\n';
  });

  const blob = new Blob([csvContent], { 
    type: 'text/csv;charset=utf-8' 
  });
  
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  link.href = url;
  link.download = `${currentMacroprocess.name}_relatorio.csv`;
  link.style.display = 'none';
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  setTimeout(() => URL.revokeObjectURL(url), 100);
  
  showToast('Planilha CSV exportada!');
};

// =============================================
// SISTEMA DE TAGS PARA RELATÓRIOS
// =============================================

// Extrai todos os responsáveis únicos de uma empresa
const getAllResponsibles = (company) => {
  const responsibles = new Set();
  
  if (!data || !data[company] || !data[company].macroprocesses) {
    return [];
  }
  
  data[company].macroprocesses.forEach(macroprocess => {
    if (Array.isArray(macroprocess.steps)) {
      macroprocess.steps.forEach(step => {
        if (step.responsible && step.responsible.trim() !== '') {
          // Processa responsáveis separados por vírgula
          const stepResponsibles = step.responsible.split(',').map(r => r.trim()).filter(r => r);
          stepResponsibles.forEach(responsible => {
            responsibles.add(responsible);
          });
        }
      });
    }
  });
  
  return Array.from(responsibles).sort();
};

// Renderiza as tags selecionadas
const renderSelectedTags = () => {
  tagsDisplay.innerHTML = '';
  selectedTags.forEach(tag => {
    const tagElement = document.createElement('div');
    tagElement.className = 'tag';
    tagElement.innerHTML = `
      ${tag}
      <button type="button" class="tag-remove" data-tag="${tag}">×</button>
    `;
    tagsDisplay.appendChild(tagElement);
  });

  // Event listeners para remover tags
  tagsDisplay.querySelectorAll('.tag-remove').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const tagToRemove = e.target.dataset.tag;
      selectedTags.delete(tagToRemove);
      renderSelectedTags();
      updateReportSummary();
    });
  });
};

// Renderiza as tags disponíveis
const renderAvailableTags = (company) => {
  tagsList.innerHTML = '';
  availableTags = new Set(getAllResponsibles(company));
  
  if (availableTags.size === 0) {
    const emptyMsg = document.createElement('div');
    emptyMsg.className = 'form-hint';
    emptyMsg.textContent = 'Nenhum responsável encontrado nos macroprocessos desta empresa.';
    tagsList.appendChild(emptyMsg);
    return;
  }

  Array.from(availableTags).sort().forEach(tag => {
    if (!selectedTags.has(tag)) {
      const tagElement = document.createElement('span');
      tagElement.className = 'available-tag';
      tagElement.textContent = tag;
      tagElement.addEventListener('click', () => {
        selectedTags.add(tag);
        renderSelectedTags();
        renderAvailableTags(company);
        updateReportSummary();
      });
      tagsList.appendChild(tagElement);
    }
  });
};

// Mostra sugestões enquanto digita
const showSuggestions = (input) => {
  const value = input.value.trim().toLowerCase();
  tagsSuggestions.innerHTML = '';
  
  if (value === '') {
    tagsSuggestions.classList.remove('show');
    return;
  }

  const matchingTags = Array.from(availableTags)
    .filter(tag => 
      tag.toLowerCase().includes(value) && 
      !selectedTags.has(tag)
    )
    .slice(0, 5);

  if (matchingTags.length === 0) {
    tagsSuggestions.classList.remove('show');
    return;
  }

  matchingTags.forEach(tag => {
    const suggestion = document.createElement('div');
    suggestion.className = 'suggestion-item';
    suggestion.textContent = tag;
    suggestion.addEventListener('click', () => {
      selectedTags.add(tag);
      renderSelectedTags();
      renderAvailableTags(reportCompanySelect.value);
      responsibleInput.value = '';
      tagsSuggestions.classList.remove('show');
      updateReportSummary();
    });
    tagsSuggestions.appendChild(suggestion);
  });

  tagsSuggestions.classList.add('show');
};

// Adiciona tag a partir do input CORRIGIDO
const addTagFromInput = () => {
  const value = responsibleInput.value.trim();
  if (value === '') return;

  // Se o valor contém vírgula, processa múltiplas tags
  if (value.includes(',')) {
    const tagsToAdd = value.split(',').map(tag => tag.trim()).filter(tag => tag !== '');
    tagsToAdd.forEach(tag => {
      if (tag !== '' && !selectedTags.has(tag)) {
        selectedTags.add(tag);
      }
    });
  } else {
    if (!selectedTags.has(value)) {
      selectedTags.add(value);
    }
  }

  responsibleInput.value = '';
  renderSelectedTags();
  renderAvailableTags(reportCompanySelect.value);
  updateReportSummary();
  tagsSuggestions.classList.remove('show');
  
  // Focar no input novamente
  setTimeout(() => responsibleInput.focus(), 10);
};

// =============================================
// FUNÇÕES DE RELATÓRIOS CORRIGIDAS
// =============================================

// Gera o relatório completo
const generateActivitiesReport = (company, selectedTags) => {
  if (!data || !data[company] || !data[company].macroprocesses) {
    return [];
  }
  
  const report = [];
  const filterTags = Array.from(selectedTags);
  
  data[company].macroprocesses.forEach(macroprocess => {
    if (Array.isArray(macroprocess.steps)) {
      macroprocess.steps.forEach((step, stepIndex) => {
        const stepResponsibles = step.responsible ? 
          step.responsible.split(',').map(r => r.trim()).filter(r => r) : [];
        
        // Filtra por tags selecionadas
        const matchesFilter = filterTags.length === 0 || 
          filterTags.some(tag => stepResponsibles.includes(tag));
        
        if (matchesFilter) {
          report.push({
            macroprocess: macroprocess.name,
            macroprocessDescription: macroprocess.description || '',
            macroprocessColor: macroprocess.color || '#6366f1',
            stepIndex: stepIndex + 1,
            stepName: step.name || '',
            stepType: step.type || 'execution',
            responsible: step.responsible || '',
            sector: step.sector || '',
            description: step.description || '',
            hasRisk: step.hasRisk ? 'Sim' : 'Não',
            riskDescription: step.riskDescription || '',
            riskControl: step.riskControl || '',
            conditionalName: step.conditionalName || '',
            yesTarget: step.yesTarget || '',
            noMessage: step.noMessage || ''
          });
        }
      });
    }
  });
  
  return report;
};

// Exporta relatório para CSV CORRIGIDO
const exportReportToCSV = (report, company, selectedTags) => {
  if (report.length === 0) {
    showToast('Nenhum dado encontrado para exportar');
    return;
  }
  
  const headers = [
    'Macroprocesso',
    'Descrição do Macroprocesso',
    'Número da Etapa',
    'Nome da Etapa',
    'Tipo de Etapa',
    'Responsáveis',
    'Setor',
    'Descrição da Etapa',
    'Possui Risco?',
    'Descrição do Risco',
    'Medidas de Controle',
    'Nome da Condicional'
  ];
  
  // Corrigindo encoding UTF-8 sem BOM problemático
  let csvContent = '';
  csvContent += headers.join(';') + '\r\n';
  
  report.forEach(item => {
    const row = [
      item.macroprocess,
      item.macroprocessDescription,
      item.stepIndex,
      item.stepName,
      getStepTypeLabel(item.stepType),
      item.responsible,
      item.sector,
      item.description,
      item.hasRisk,
      item.riskDescription,
      item.riskControl,
      item.conditionalName
    ].map(field => `"${String(field || '').replace(/"/g, '""')}"`).join(';');
    
    csvContent += row + '\r\n';
  });
  
  // Criar blob corretamente
  const blob = new Blob([csvContent], { 
    type: 'text/csv;charset=utf-8' 
  });
  
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  const companyName = company === 'obraprime' ? 'ObraPrima' : 'Qualis';
  const tagsSuffix = selectedTags.size > 0 ? 
    `_${Array.from(selectedTags).join('_').replace(/[^\w]/g, '_').substring(0, 30)}` : 
    '_TodosResponsaveis';
  const fileName = `Relatorio_Atividades_${companyName}${tagsSuffix}_${new Date().toISOString().split('T')[0]}.csv`;
  
  link.href = url;
  link.download = fileName;
  link.style.display = 'none';
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  // Clean up
  setTimeout(() => URL.revokeObjectURL(url), 100);
  
  showToast(`📊 Relatório exportado: ${fileName}`);
};

// Helper function para obter label do tipo de etapa
const getStepTypeLabel = (stepType) => {
  const types = {
    'execution': '🎯 Execução',
    'conditional': '🔀 Condicional',
    'approval': '✅ Aprovação',
    'monitoring': '📊 Acompanhamento'
  };
  return types[stepType] || stepType;
};

// Atualiza o resumo do relatório
const updateReportSummary = () => {
  const company = reportCompanySelect.value;
  const report = generateActivitiesReport(company, selectedTags);
  const totalActivities = report.length;
  
  if (totalActivities === 0) {
    reportSummary.textContent = 'Nenhuma atividade encontrada com os filtros selecionados.';
    reportInfo.style.display = 'none';
  } else {
    const uniqueMacroprocesses = new Set(report.map(item => item.macroprocess)).size;
    const uniqueResponsibles = new Set();
    report.forEach(item => {
      if (item.responsible) {
        item.responsible.split(',').map(r => r.trim()).filter(r => r).forEach(r => uniqueResponsibles.add(r));
      }
    });
    const stepsWithRisk = report.filter(item => item.hasRisk === 'Sim').length;
    
    let summaryText = `
      <div style="line-height: 1.6;">
        <strong>${totalActivities}</strong> atividade(s) encontrada(s)<br>
        Em <strong>${uniqueMacroprocesses}</strong> macroprocesso(s)<br>
    `;
    
    if (selectedTags.size > 0) {
      summaryText += `Filtrado por: <strong>${Array.from(selectedTags).join(', ')}</strong><br>`;
    } else {
      summaryText += `Envolvendo <strong>${uniqueResponsibles.size}</strong> responsável(eis)<br>`;
    }
    
    if (stepsWithRisk > 0) {
      summaryText += `<strong>${stepsWithRisk}</strong> etapa(s) com riscos identificados`;
    }
    
    summaryText += `</div>`;
    
    reportSummary.innerHTML = summaryText;
    reportInfo.style.display = 'block';
  }
};

// =============================================
// SISTEMA DE GRÁFICOS MELHORADO COM LAYOUT OTIMIZADO
// =============================================

// Popula o select de responsáveis para gráficos
const populateChartResponsibles = (company) => {
  chartResponsibleSelect.innerHTML = '';
  
  const responsibles = getAllResponsibles(company);
  
  if (responsibles.length === 0) {
    const option = document.createElement('option');
    option.value = "";
    option.textContent = "Nenhum responsável encontrado";
    option.disabled = true;
    chartResponsibleSelect.appendChild(option);
    return;
  }

  responsibles.forEach(responsible => {
    const option = document.createElement('option');
    option.value = responsible;
    option.textContent = responsible;
    chartResponsibleSelect.appendChild(option);
  });
};

// Gera dados para o gráfico de distribuição
const generateDistributionData = (company, responsible) => {
  if (!data || !data[company] || !data[company].macroprocesses) {
    return { labels: [], data: [], colors: [] };
  }

  const macroprocessCount = {};
  const macroprocessColors = {};
  let totalActivities = 0;

  data[company].macroprocesses.forEach(macroprocess => {
    if (Array.isArray(macroprocess.steps)) {
      macroprocess.steps.forEach(step => {
        const stepResponsibles = step.responsible ? 
          step.responsible.split(',').map(r => r.trim()).filter(r => r) : [];
        
        if (stepResponsibles.includes(responsible)) {
          macroprocessCount[macroprocess.name] = (macroprocessCount[macroprocess.name] || 0) + 1;
          macroprocessColors[macroprocess.name] = macroprocess.color || '#6366f1';
          totalActivities++;
        }
      });
    }
  });

  const labels = Object.keys(macroprocessCount);
  const dataValues = Object.values(macroprocessCount);
  const colors = labels.map(label => macroprocessColors[label]);

  return {
    labels,
    data: dataValues,
    colors,
    totalActivities
  };
};

// Renderiza o gráfico de pizza com legenda nativa melhorada
const renderDistributionChart = (company, responsible) => {
  if (distributionChart) {
    distributionChart.destroy();
  }

  const chartData = generateDistributionData(company, responsible);
  
  if (chartData.labels.length === 0) {
    chartInfo.style.display = 'none';
    distributionChartCanvas.style.display = 'none';
    showToast('Nenhuma atividade encontrada para este responsável');
    return;
  }

  distributionChartCanvas.style.display = 'block';
  
  const ctx = distributionChartCanvas.getContext('2d');
  
  // Configuração melhorada do gráfico com legenda nativa
  distributionChart = new Chart(ctx, {
    type: 'pie',
    data: {
      labels: chartData.labels.map((label, index) => {
        const value = chartData.data[index];
        const total = chartData.data.reduce((sum, val) => sum + val, 0);
        const percentage = ((value / total) * 100).toFixed(1);
        return `${label} (${percentage}%)`;
      }),
      datasets: [{
        data: chartData.data,
        backgroundColor: chartData.colors,
        borderColor: '#fff',
        borderWidth: 3,
        hoverOffset: 20
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'right',
          labels: {
            padding: 20,
            usePointStyle: true,
            pointStyle: 'circle',
            font: {
              size: 14,
              weight: '600',
              family: "'Inter', sans-serif"
            },
            color: getComputedStyle(document.body).getPropertyValue('--text-color'),
            generateLabels: function(chart) {
              const data = chart.data;
              if (data.labels.length && data.datasets.length) {
                return data.labels.map((label, i) => {
                  const value = data.datasets[0].data[i];
                  const total = data.datasets[0].data.reduce((a, b) => a + b, 0);
                  const percentage = ((value / total) * 100).toFixed(1);
                  
                  return {
                    text: `${label}`,
                    fillStyle: data.datasets[0].backgroundColor[i],
                    strokeStyle: data.datasets[0].borderColor,
                    lineWidth: data.datasets[0].borderWidth,
                    hidden: false,
                    index: i,
                    value: value,
                    percentage: percentage
                  };
                });
              }
              return [];
            }
          }
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              const label = context.label || '';
              const value = context.raw || 0;
              const total = context.dataset.data.reduce((a, b) => a + b, 0);
              const percentage = ((value / total) * 100).toFixed(1);
              return `${label.replace(/ \(\d+\.\d+%\)$/, '')}: ${value} atividades (${percentage}%)`;
            }
          }
        }
      },
      layout: {
        padding: {
          left: 10,
          right: 10,
          top: 10,
          bottom: 10
        }
      },
      animation: {
        animateScale: true,
        animateRotate: true
      }
    }
  });

  // Atualizar informações do gráfico
  updateChartSummary(chartData, responsible);
};

// Atualiza o resumo do gráfico
const updateChartSummary = (chartData, responsible) => {
  const totalActivities = chartData.totalActivities;
  const uniqueMacroprocesses = chartData.labels.length;
  
  let mainMacroprocess = '';
  let mainPercentage = 0;
  
  if (chartData.data.length > 0) {
    const maxIndex = chartData.data.indexOf(Math.max(...chartData.data));
    mainMacroprocess = chartData.labels[maxIndex];
    mainPercentage = ((chartData.data[maxIndex] / totalActivities) * 100).toFixed(1);
  }

  const summaryText = `
    <div style="line-height: 1.6; text-align: center;">
      <strong style="color: var(--primary-color);">${responsible}</strong><br>
      <strong>${totalActivities}</strong> atividades totais<br>
      Distribuídas em <strong>${uniqueMacroprocesses}</strong> macroprocesso(s)<br>
      <em>${mainMacroprocess}</em> representa <strong>${mainPercentage}%</strong> das atividades
    </div>
  `;

  chartSummary.innerHTML = summaryText;
  chartInfo.style.display = 'block';
};

// Exporta o gráfico como PNG SEM data/hora
const exportChartAsPNG = () => {
  if (!distributionChart) {
    showToast('Nenhum gráfico para exportar');
    return;
  }

  // Criar um canvas temporário para exportação com melhor qualidade
  const originalCanvas = distributionChartCanvas;
  const tempCanvas = document.createElement('canvas');
  const tempCtx = tempCanvas.getContext('2d');
  
  // Configurar o canvas temporário com maior resolução
  const scale = 2;
  tempCanvas.width = originalCanvas.width * scale;
  tempCanvas.height = originalCanvas.height * scale;
  
  tempCtx.scale(scale, scale);
  tempCtx.drawImage(originalCanvas, 0, 0);
  
  // REMOVIDO: Adicionar informações extras no PNG
  // tempCtx.font = '16px Inter';
  // tempCtx.fillStyle = getComputedStyle(document.body).getPropertyValue('--text-color');
  // tempCtx.textAlign = 'center';
  // tempCtx.fillText(`Exportado em: ${new Date().toLocaleString()}`, tempCanvas.width / (2 * scale), tempCanvas.height / scale - 20);
  
  const image = tempCanvas.toDataURL('image/png');
  const link = document.createElement('a');
  
  const company = chartCompanySelect.value;
  const responsible = chartResponsibleSelect.value;
  const companyName = company === 'obraprime' ? 'ObraPrima' : 'Qualis';
  const fileName = `Grafico_Atividades_${companyName}_${responsible}_${new Date().toISOString().split('T')[0]}.png`;
  
  link.href = image;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  showToast(`📈 Gráfico exportado: ${fileName}`);
};

// =============================================
// EVENT LISTENERS PARA RELATÓRIOS
// =============================================

reportsBtn.addEventListener('click', () => {
  if (isReadOnlyMode) {
    showToast('Relatórios não disponíveis em modo de visualização');
    return;
  }
  
  const currentTab = document.querySelector('.tab.active');
  const defaultCompany = currentTab ? currentTab.dataset.company : 'obraprime';
  
  reportCompanySelect.value = defaultCompany;
  selectedTags.clear();
  renderSelectedTags();
  renderAvailableTags(defaultCompany);
  updateReportSummary();
  showModal(reportsModal);
});

reportCompanySelect.addEventListener('change', () => {
  const company = reportCompanySelect.value;
  selectedTags.clear();
  renderSelectedTags();
  renderAvailableTags(company);
  updateReportSummary();
});

// Event listeners para o sistema de tags CORRIGIDO
responsibleInput.addEventListener('input', (e) => {
  showSuggestions(e.target);
});

responsibleInput.addEventListener('keydown', (e) => {
  if (e.key === ',' || e.key === 'Enter') {
    e.preventDefault();
    addTagFromInput();
  } else if (e.key === 'Backspace' && responsibleInput.value === '' && selectedTags.size > 0) {
    // Remove a última tag ao pressionar Backspace com input vazio
    const tagsArray = Array.from(selectedTags);
    const lastTag = tagsArray[tagsArray.length - 1];
    selectedTags.delete(lastTag);
    renderSelectedTags();
    renderAvailableTags(reportCompanySelect.value);
    updateReportSummary();
  }
});

responsibleInput.addEventListener('blur', () => {
  setTimeout(() => {
    // Adiciona qualquer texto restante como tag
    if (responsibleInput.value.trim() !== '') {
      addTagFromInput();
    }
    tagsSuggestions.classList.remove('show');
  }, 200);
});

generateReportBtn.addEventListener('click', () => {
  const company = reportCompanySelect.value;
  const report = generateActivitiesReport(company, selectedTags);
  exportReportToCSV(report, company, selectedTags);
  hideModal(reportsModal);
});

cancelReportBtn.addEventListener('click', () => {
  selectedTags.clear();
  hideModal(reportsModal);
});

// =============================================
// EVENT LISTENERS PARA GRÁFICOS COM LAYOUT OTIMIZADO
// =============================================

chartsBtn.addEventListener('click', () => {
  if (isReadOnlyMode) {
    showToast('Gráficos não disponíveis em modo de visualização');
    return;
  }
  
  const currentTab = document.querySelector('.tab.active');
  const defaultCompany = currentTab ? currentTab.dataset.company : 'obraprime';
  
  chartCompanySelect.value = defaultCompany;
  populateChartResponsibles(defaultCompany);
  chartInfo.style.display = 'none';
  distributionChartCanvas.style.display = 'none';
  
  // Ajustar altura do modal para melhor visualização
  chartsModal.querySelector('.modal-content').style.maxHeight = '85vh';
  chartsModal.querySelector('.modal-content').style.overflowY = 'auto';
  
  showModal(chartsModal);
});

chartCompanySelect.addEventListener('change', () => {
  const company = chartCompanySelect.value;
  populateChartResponsibles(company);
  chartInfo.style.display = 'none';
  distributionChartCanvas.style.display = 'none';
  if (distributionChart) {
    distributionChart.destroy();
    distributionChart = null;
  }
});

chartResponsibleSelect.addEventListener('change', (e) => {
  const company = chartCompanySelect.value;
  const responsible = e.target.value;
  
  if (responsible) {
    renderDistributionChart(company, responsible);
  } else {
    chartInfo.style.display = 'none';
    distributionChartCanvas.style.display = 'none';
    if (distributionChart) {
      distributionChart.destroy();
      distributionChart = null;
    }
  }
});

exportChartBtn.addEventListener('click', exportChartAsPNG);

cancelChartBtn.addEventListener('click', () => {
  if (distributionChart) {
    distributionChart.destroy();
    distributionChart = null;
  }
  hideModal(chartsModal);
});

// =============================================
// EVENT LISTENERS PRINCIPAIS
// =============================================

// Modo somente leitura
const setReadOnlyMode = () => {
  const urlParams = new URLSearchParams(window.location.search);
  const isReadOnly = urlParams.has('readonly');
  const editButtons = document.querySelectorAll('.edit-btn, .delete-btn, .copy-btn');
  const newMacroBtn = document.getElementById('newMacroprocessBtn');
  const newMacroCard = document.querySelector('.new-macroprocess-card');
  const flowActionButtons = document.querySelectorAll('#addStepBtn, .edit-step-btn, .delete-step-btn');

  if (isReadOnly) {
    isReadOnlyMode = true;
    editButtons.forEach(btn => btn.style.display = 'none');
    flowActionButtons.forEach(btn => btn.style.display = 'none');
    if (newMacroBtn) newMacroBtn.style.display = 'none';
    if (newMacroCard) newMacroCard.style.display = 'none';
    if (pasteBtn) pasteBtn.style.display = 'none';
    if (reportsBtn) reportsBtn.style.display = 'none';
    if (chartsBtn) chartsBtn.style.display = 'none';
  } else {
    isReadOnlyMode = false;
    editButtons.forEach(btn => btn.style.display = '');
    flowActionButtons.forEach(btn => btn.style.display = '');
    if (newMacroBtn) newMacroBtn.style.display = '';
    if (newMacroCard) newMacroCard.style.display = '';
    if (reportsBtn) reportsBtn.style.display = '';
    if (chartsBtn) chartsBtn.style.display = '';
    updatePasteButtonVisibility();
  }
};

// Tema claro/escuro
const loadTheme = () => {
  const savedTheme = localStorage.getItem('theme') || 'light';
  if (savedTheme === 'dark') {
    document.body.classList.add('dark-mode');
    themeToggleBtn.textContent = '☀️ Modo Claro';
  } else {
    document.body.classList.remove('dark-mode');
    themeToggleBtn.textContent = '🌙 Modo Escuro';
  }
};

// Listeners de Eventos Globais
document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    if (isReadOnlyMode) return;
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    currentCompany = tab.dataset.company;
    currentMacroprocess = null;
    currentMacroprocessIndex = null;
    showMacroprocessGrid();
  });
});

backBtn.addEventListener('click', showMacroprocessGrid);

newMacroprocessBtn.addEventListener('click', () => {
  if (isReadOnlyMode) return;
  macroprocessForm.reset();
  macroprocessModal.dataset.editIndex = '';
  macroprocessNameError.style.display = 'none';
  showModal(macroprocessModal);
});

// Botão Colar Macroprocesso
if (pasteBtn) {
  pasteBtn.addEventListener('click', async () => {
    if (isReadOnlyMode || !copiedMacroprocess) return;
    
    // Cria uma cópia profunda para evitar referências
    const newMacroprocess = JSON.parse(JSON.stringify(copiedMacroprocess));
    newMacroprocess.name = `${newMacroprocess.name} (cópia)`;
    
    if (!data[currentCompany].macroprocesses) {
      data[currentCompany].macroprocesses = [];
    }
    
    data[currentCompany].macroprocesses.push(newMacroprocess);
    await saveData();
    renderMacroprocesses();
    showToast(`Macroprocesso colado em ${currentCompany === 'obraprime' ? 'Obra Prima' : 'Qualis'}!`);
  });
}

macroprocessForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = macroprocessForm.querySelector('[name="macroprocessName"]').value;
  const description = macroprocessForm.querySelector('[name="macroprocessDescription"]').value;
  const color = selectedColorInput.value;
  const editIndex = macroprocessModal.dataset.editIndex;

  if (!name.trim()) {
    macroprocessNameError.style.display = 'block';
    return;
  }
  
  if (!data[currentCompany].macroprocesses) {
    data[currentCompany].macroprocesses = [];
  }
  
  if (editIndex !== '') {
    const index = parseInt(editIndex);
    data[currentCompany].macroprocesses[index].name = name;
    data[currentCompany].macroprocesses[index].description = description;
    data[currentCompany].macroprocesses[index].color = color;
    showToast('Macroprocesso atualizado!');
  } else {
    data[currentCompany].macroprocesses.push({ 
      name, 
      description, 
      color, 
      steps: [] 
    });
    showToast('Macroprocesso criado!');
  }
  
  await saveData();
  renderMacroprocesses();
  hideModal(macroprocessModal);
});

cancelMacroprocessBtn.addEventListener('click', () => hideModal(macroprocessModal));

colorOptions.forEach(option => {
  option.addEventListener('click', () => {
    colorOptions.forEach(opt => opt.classList.remove('active'));
    option.classList.add('active');
    selectedColorInput.value = option.dataset.color;
  });
});

addStepBtn.addEventListener('click', () => {
  if (isReadOnlyMode) return;
  stepForm.reset();
  stepModalTitle.textContent = 'Nova Etapa';
  stepIndexInput.value = -1;
  stepNameError.style.display = 'none';
  conditionalFields.style.display = 'none';
  riskFields.style.display = 'none';
  renderStepPositionOptions();
  showModal(stepModal);
});

stepForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const stepName = stepForm.querySelector('[name="stepName"]').value;
  if (!stepName.trim()) {
    stepNameError.style.display = 'block';
    return;
  }

  const stepIndex = parseInt(stepIndexInput.value);
  const stepPosition = parseInt(stepPositionSelect.value);

  const newStep = {
    name: stepName,
    responsible: stepForm.querySelector('[name="responsible"]').value,
    sector: stepForm.querySelector('[name="sector"]').value,
    description: stepForm.querySelector('[name="description"]').value,
    type: stepForm.querySelector('[name="stepType"]').value,
    hasRisk: hasRiskCheckbox.checked,
    riskDescription: hasRiskCheckbox.checked ? stepForm.querySelector('[name="riskDescription"]').value : '',
    riskControl: hasRiskCheckbox.checked ? stepForm.querySelector('[name="riskControl"]').value : '',
  };
  
  if (newStep.type === 'conditional') {
    newStep.yesTarget = yesTargetSelect.value;
    newStep.noMessage = stepForm.querySelector('[name="noMessage"]').value;
    newStep.conditionalName = stepForm.querySelector('[name="conditionalName"]').value;
  }
  
  if (!data[currentCompany].macroprocesses[currentMacroprocessIndex].steps) {
    data[currentCompany].macroprocesses[currentMacroprocessIndex].steps = [];
  }
  
  if (stepIndex === -1) {
    data[currentCompany].macroprocesses[currentMacroprocessIndex].steps.splice(stepPosition, 0, newStep);
    showToast('Etapa adicionada!');
  } else {
    data[currentCompany].macroprocesses[currentMacroprocessIndex].steps[stepIndex] = newStep;
    if (stepPosition !== stepIndex) {
      const [movedStep] = data[currentCompany].macroprocesses[currentMacroprocessIndex].steps.splice(stepIndex, 1);
      data[currentCompany].macroprocesses[currentMacroprocessIndex].steps.splice(stepPosition, 0, movedStep);
    }
    showToast('Etapa atualizada!');
  }

  await saveData();
  renderFlow();
  hideModal(stepModal);
});

cancelStepBtn.addEventListener('click', () => hideModal(stepModal));

stepTypeSelect.addEventListener('change', (e) => {
  conditionalFields.style.display = e.target.value === 'conditional' ? 'block' : 'none';
  if (e.target.value === 'conditional') {
    renderConditionalOptions();
  }
});

hasRiskCheckbox.addEventListener('change', (e) => {
  riskFields.style.display = e.target.checked ? 'block' : 'none';
});

themeToggleBtn.addEventListener('click', () => {
  if (document.body.classList.contains('dark-mode')) {
    document.body.classList.remove('dark-mode');
    localStorage.setItem('theme', 'light');
    themeToggleBtn.textContent = '☀️ Modo Claro';
  } else {
    document.body.classList.add('dark-mode');
    localStorage.setItem('theme', 'dark');
    themeToggleBtn.textContent = '☀️ Modo Claro';
  }
});

shareBtn.addEventListener('click', () => {
  let link = '';
  if (macroprocessGrid.style.display !== 'none' && flowView.style.display === 'none') {
    link = `${window.location.origin}${window.location.pathname}?readonly=1`;
  } else {
    if (currentMacroprocessIndex !== null) {
      link = `${window.location.origin}${window.location.pathname}?company=${currentCompany}&macroprocess=${currentMacroprocessIndex}&readonly=1`;
    } else {
      showToast('Por favor, selecione um macroprocesso primeiro.');
      return;
    }
  }
  if (navigator.clipboard) {
    navigator.clipboard.writeText(link).then(() => {
      showToast('Link copiado!');
    }, () => {
      window.prompt('Copie o link:', link);
    });
  } else {
    window.prompt('Copie o link:', link);
  }
});

copyLinkBtn.addEventListener('click', () => {
  shareLinkInput.select();
  document.execCommand('copy');
  showToast('Link copiado!');
});

exportCsvBtn.addEventListener('click', exportToCsv);

// Inicialização
window.addEventListener('DOMContentLoaded', async () => {
  console.log('Iniciando aplicação Flowpro...');
  
  try {
    await initData();
    console.log('Dados inicializados com sucesso');
    
    const urlParams = new URLSearchParams(window.location.search);
    const companyFromUrl = urlParams.get('company');
    const macroprocessFromUrl = urlParams.get('macroprocess');
    const isReadOnlyGlobal = urlParams.has('readonly');

    if (isReadOnlyGlobal) {
      showMacroprocessGrid();
      document.querySelectorAll('.tab').forEach(tab => {
        tab.onclick = () => {
          if (isReadOnlyMode) {
            document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            currentCompany = tab.dataset.company;
            renderMacroprocesses();
          }
        };
      });
    } else if (companyFromUrl && macroprocessFromUrl !== null) {
      currentCompany = companyFromUrl;
      const index = parseInt(macroprocessFromUrl);
      if (data[currentCompany] && data[currentCompany].macroprocesses && data[currentCompany].macroprocesses[index]) {
        currentMacroprocessIndex = index;
        currentMacroprocess = data[currentCompany].macroprocesses[index];
        document.querySelectorAll('.tab').forEach(tab => tab.classList.remove('active'));
        document.querySelector(`.tab[data-company="${currentCompany}"]`).classList.add('active');
        showFlowView();
      } else {
        showMacroprocessGrid();
      }
    } else {
      showMacroprocessGrid();
    }
    
    loadTheme();
    setReadOnlyMode();
    
    console.log('Aplicação carregada com sucesso!');
  } catch (error) {
    console.error('Erro ao carregar aplicação:', error);
  }
});