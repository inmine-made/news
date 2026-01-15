document.addEventListener('DOMContentLoaded', () => {
    // 1. Initial Parsing
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(xmlData, "text/xml");
    const editorials = [];

    const editorialNodes = xmlDoc.getElementsByTagName('editorial');
    for (let i = 0; i < editorialNodes.length; i++) {
        const node = editorialNodes[i];
        const structure = node.getElementsByTagName('structure')[0];

        // Helper to safely get text content
        const getText = (parent, tag) => {
            const el = parent.getElementsByTagName(tag)[0];
            return el ? el.textContent.trim() : '';
        };

        editorials.push({
            id: node.getAttribute('id'),
            title: getText(node, 'title'),
            author: getText(node, 'author'),
            date: getText(node, 'date'),
            structure: {
                background: getText(structure, 'background'),
                evidence: getText(structure, 'evidence'),
                argument: getText(structure, 'argument'),
                fact: getText(structure, 'fact')
            }
        });
    }

    // 2. State & Elements
    let currentSearchType = 'all'; // all, author, background, keyword, fact
    const menuSection = document.getElementById('menu-section');
    const searchSection = document.getElementById('search-section'); // Initially hidden in CSS
    const startBtn = document.getElementById('start-search-btn');
    const backBtn = document.getElementById('back-to-menu'); // If we want one
    const searchInput = document.getElementById('search-input');
    const resultsContainer = document.getElementById('results-grid');
    const tabBtns = document.querySelectorAll('.tab-btn');
    const modal = document.getElementById('editorial-modal');
    const closeModal = document.querySelector('.close-btn');

    // 3. Event Listeners
    startBtn.addEventListener('click', (e) => {
        e.preventDefault();
        menuSection.style.display = 'none';
        searchSection.style.display = 'block';
        searchSection.classList.add('fade-in');
        searchInput.focus();
        renderResults(editorials); // Show all initially
    });

    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            // Update UI
            tabBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            // Update State
            currentSearchType = btn.dataset.type;

            // Re-run search
            handleSearch(searchInput.value);

            // Update placeholder
            updatePlaceholder();
        });
    });

    searchInput.addEventListener('input', (e) => {
        handleSearch(e.target.value);
    });

    closeModal.addEventListener('click', () => {
        modal.style.display = 'none';
    });

    window.addEventListener('click', (e) => {
        if (e.target === modal) {
            modal.style.display = 'none';
        }
    });

    // 4. Helper Functions
    function updatePlaceholder() {
        const typeMap = {
            'all': '전체 텍스트 검색...',
            'author': '작성자 이름 검색...',
            'background': '배경 지식/맥락 검색...',
            'keyword': '핵심 키워드(제목, 주장) 검색...',
            'fact': '사실 정보(통계, 수치) 검색...'
        };
        searchInput.placeholder = typeMap[currentSearchType] || '검색어를 입력하세요...';
    }

    function handleSearch(query) {
        const lowerQuery = query.toLowerCase().trim();

        if (!lowerQuery) {
            renderResults(editorials);
            return;
        }

        const filtered = editorials.filter(item => {
            switch (currentSearchType) {
                case 'author':
                    return item.author.toLowerCase().includes(lowerQuery);
                case 'background':
                    return item.structure.background.toLowerCase().includes(lowerQuery);
                case 'keyword':
                    // Keyword searches Title and Argument
                    return item.title.toLowerCase().includes(lowerQuery) ||
                        item.structure.argument.toLowerCase().includes(lowerQuery);
                case 'fact':
                    return item.structure.fact.toLowerCase().includes(lowerQuery);
                case 'all':
                default:
                    return JSON.stringify(item).toLowerCase().includes(lowerQuery);
            }
        });

        renderResults(filtered, lowerQuery);
    }

    function highlightText(text, query) {
        if (!query) return text;
        const regex = new RegExp(`(${query})`, 'gi');
        return text.replace(regex, '<span class="highlight">$1</span>');
    }

    function renderResults(items, query = '') {
        resultsContainer.innerHTML = '';

        if (items.length === 0) {
            resultsContainer.innerHTML = '<div style="grid-column: 1/-1; text-align: center; color: var(--text-secondary); padding: 3rem;">검색 결과가 없습니다.</div>';
            return;
        }

        items.forEach(item => {
            const card = document.createElement('div');
            card.className = 'editorial-card fade-in';
            card.onclick = () => openModal(item);

            // Determine excerpt based on search type to show relevant context
            let excerpt = item.structure.background; // default
            if (currentSearchType === 'fact') excerpt = item.structure.fact;
            if (currentSearchType === 'keyword') excerpt = item.structure.argument;
            if (currentSearchType === 'all' && query) {
                // Find which field has the query and show that
                if (item.structure.evidence.toLowerCase().includes(query)) excerpt = item.structure.evidence;
                if (item.structure.argument.toLowerCase().includes(query)) excerpt = item.structure.argument;
                if (item.structure.fact.toLowerCase().includes(query)) excerpt = item.structure.fact;
                if (item.structure.background.toLowerCase().includes(query)) excerpt = item.structure.background;
            }

            // Highlight in Title and Excerpt
            const displayTitle = highlightText(item.title, query);
            const displayExcerpt = highlightText(excerpt, query);
            const displayAuthor = highlightText(item.author, query);

            card.innerHTML = `
                <div class="card-date">${item.date}</div>
                <div class="card-title">${displayTitle}</div>
                <div class="card-author">${displayAuthor}</div>
                <div class="card-excerpt">${displayExcerpt}</div>
                ${currentSearchType !== 'all' ? `<div class="tag">${getTypeLabel(currentSearchType)}</div>` : ''}
            `;
            resultsContainer.appendChild(card);
        });
    }

    function openModal(item) {
        const modalContent = document.getElementById('modal-body-content');
        modalContent.innerHTML = `
            <div class="modal-header">
                <h2 class="modal-title">${item.title}</h2>
                <div class="modal-meta">
                    <span>${item.author}</span>
                    <span>${item.date}</span>
                </div>
            </div>
            <div class="modal-section">
                <h3>Background</h3>
                <p>${item.structure.background}</p>
            </div>
            <div class="modal-section">
                <h3>Evidence</h3>
                <p>${item.structure.evidence}</p>
            </div>
            <div class="modal-section">
                <h3>Argument</h3>
                <p>${item.structure.argument}</p>
            </div>
            <div class="modal-section">
                <h3>Fact</h3>
                <p>${item.structure.fact}</p>
            </div>
        `;
        modal.style.display = 'block';
    }

    function getTypeLabel(type) {
        const map = {
            'author': '작성자',
            'background': '배경 지식',
            'keyword': '키워드',
            'fact': '사실 정보',
            'all': '전체'
        };
        return map[type];
    }
});
