
/* =========================================================
   PROJETO SANTIFICAÇÃO — MINISTÉRIO ATALAIA
   Arquivo: script.js

   FUNCIONALIDADES:
   1. Pesquisa de mensagens
   2. Expandir e recolher acordeões
   3. Controle de progresso
   4. Salvar mensagens concluídas
   5. Pausar outros áudios automaticamente
   6. Navegação direta por mensagem
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {
    "use strict";

    const courseContent = document.getElementById("courseContent");
    const searchInput = document.getElementById("searchInput");
    const expandAllButton = document.getElementById("expandAll");
    const collapseAllButton = document.getElementById("collapseAll");

    const progressText = document.getElementById("progressText");
    const progressBar = document.getElementById("progressBar");
    const progressFill = document.getElementById("progressFill");
    const resultsCount = document.getElementById("resultsCount");

    if (!courseContent) {
        console.warn("Elemento #courseContent não encontrado.");
        return;
    }

    const STORAGE_KEY =
        "ministerioAtalaia.projetoSantificacao.concluidas.v1";

    const lessons = Array.from(
        courseContent.querySelectorAll(".lesson-accordion")
    );

    const completionInputs = Array.from(
        courseContent.querySelectorAll(".lesson-complete")
    );

    const allAccordions = Array.from(
        courseContent.querySelectorAll("details")
    );

    /* =====================================================
       NORMALIZAÇÃO DE TEXTO
       ===================================================== */

    function normalizeText(value) {
        return String(value || "")
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLocaleLowerCase("pt-BR")
            .trim();
    }

    function getLessonSearchText(lesson) {
        const storedText = lesson.dataset.search || "";
        const visibleText = lesson.textContent || "";

        return normalizeText(
            `${storedText} ${visibleText}`
        );
    }

    /* =====================================================
       ARMAZENAMENTO DO PROGRESSO
       ===================================================== */

    function loadCompletedLessons() {
        try {
            const saved = JSON.parse(
                localStorage.getItem(STORAGE_KEY) || "[]"
            );

            return new Set(
                Array.isArray(saved) ? saved.map(String) : []
            );

        } catch (error) {
            console.warn(
                "Não foi possível recuperar o progresso.",
                error
            );

            return new Set();
        }
    }

    function saveCompletedLessons(completed) {
        try {
            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify([...completed])
            );

        } catch (error) {
            console.warn(
                "Não foi possível salvar o progresso.",
                error
            );
        }
    }

    const completedLessons = loadCompletedLessons();

    /* =====================================================
       ATUALIZAÇÃO DO PROGRESSO
       ===================================================== */

    function updateProgress() {
        const total = lessons.length;

        const completed = lessons.filter((lesson) => {
            const checkbox = lesson.querySelector(
                ".lesson-complete"
            );

            return checkbox && checkbox.checked;
        }).length;

        const percentage = total > 0
            ? (completed / total) * 100
            : 0;

        if (progressText) {
            progressText.textContent =
                `${completed} de ${total} mensagens concluídas`;
        }

        if (progressFill) {
            progressFill.style.width = `${percentage}%`;
        }

        if (progressBar) {
            progressBar.setAttribute(
                "aria-valuemax",
                String(total)
            );

            progressBar.setAttribute(
                "aria-valuenow",
                String(completed)
            );

            progressBar.setAttribute(
                "aria-valuetext",
                `${completed} de ${total} mensagens concluídas`
            );
        }
    }

    /* =====================================================
       RESTAURAR PROGRESSO SALVO
       ===================================================== */

    function restoreProgress() {
        completionInputs.forEach((checkbox) => {
            const lessonId = checkbox.dataset.completion;

            if (
                lessonId &&
                completedLessons.has(lessonId)
            ) {
                checkbox.checked = true;
            }
        });

        updateProgress();
    }

    /* =====================================================
       MARCAR MENSAGEM COMO CONCLUÍDA
       ===================================================== */

    completionInputs.forEach((checkbox) => {

        checkbox.addEventListener("change", () => {

            const lessonId = checkbox.dataset.completion;

            if (lessonId) {

                if (checkbox.checked) {
                    completedLessons.add(lessonId);

                } else {
                    completedLessons.delete(lessonId);
                }

                saveCompletedLessons(completedLessons);
            }

            updateProgress();
        });

    });

    /* =====================================================
       SISTEMA DE PESQUISA
       ===================================================== */

    function clearSearchVisibility() {
        allAccordions.forEach((accordion) => {
            accordion.hidden = false;
        });
    }

    function filterLessons() {

        const query = normalizeText(
            searchInput ? searchInput.value : ""
        );

        if (!query) {

            clearSearchVisibility();

            if (resultsCount) {
                resultsCount.textContent =
                    `${lessons.length} mensagens disponíveis`;
            }

            return;
        }

        let visibleLessons = 0;

        lessons.forEach((lesson) => {

            const matches =
                getLessonSearchText(lesson).includes(query);

            lesson.hidden = !matches;

            if (matches) {

                visibleLessons++;

                let parent = lesson.parentElement;

                while (
                    parent &&
                    parent !== courseContent
                ) {

                    if (parent.matches("details")) {
                        parent.hidden = false;
                        parent.open = true;
                    }

                    parent = parent.parentElement;
                }
            }

        });

        /* Ocultar temas sem mensagens encontradas */

        const themeAccordions = Array.from(
            courseContent.querySelectorAll(".theme-accordion")
        );

        themeAccordions.forEach((theme) => {

            const hasVisibleLesson = Array.from(
                theme.querySelectorAll(".lesson-accordion")
            ).some((lesson) => !lesson.hidden);

            theme.hidden = !hasVisibleLesson;
        });

        /* Ocultar partes sem temas encontrados */

        const partAccordions = Array.from(
            courseContent.querySelectorAll(".part-accordion")
        );

        partAccordions.forEach((part) => {

            const hasVisibleTheme = Array.from(
                part.querySelectorAll(".theme-accordion")
            ).some((theme) => !theme.hidden);

            part.hidden = !hasVisibleTheme;
        });

        if (resultsCount) {

            resultsCount.textContent =
                visibleLessons === 1
                    ? "1 mensagem encontrada"
                    : `${visibleLessons} mensagens encontradas`;
        }
    }

    if (searchInput) {

        searchInput.addEventListener(
            "input",
            filterLessons
        );

        searchInput.addEventListener(
            "keydown",
            (event) => {

                if (event.key === "Escape") {

                    searchInput.value = "";

                    filterLessons();

                    searchInput.blur();
                }
            }
        );
    }

    /* =====================================================
       EXPANDIR TODOS OS ACORDEÕES
       ===================================================== */

    function expandAll() {

        allAccordions.forEach((accordion) => {

            if (!accordion.hidden) {
                accordion.open = true;
            }

        });
    }

    /* =====================================================
       RECOLHER TODOS OS ACORDEÕES
       ===================================================== */

    function collapseAll() {

        [...allAccordions].reverse().forEach((accordion) => {
            accordion.open = false;
        });

    }

    if (expandAllButton) {

        expandAllButton.addEventListener(
            "click",
            expandAll
        );
    }

    if (collapseAllButton) {

        collapseAllButton.addEventListener(
            "click",
            collapseAll
        );
    }

    /* =====================================================
       CONTROLE DOS PLAYERS DE ÁUDIO
       Apenas um áudio poderá tocar por vez.
       ===================================================== */

    const audioPlayers = Array.from(
        courseContent.querySelectorAll("audio.lesson-audio")
    );

    audioPlayers.forEach((audio) => {

        audio.addEventListener("play", () => {

            audioPlayers.forEach((otherAudio) => {

                if (
                    otherAudio !== audio &&
                    !otherAudio.paused
                ) {
                    otherAudio.pause();
                }

            });

        });

    });

    /* =====================================================
       NAVEGAÇÃO DIRETA POR MENSAGEM
       Exemplo: pagina.html#mensagem-01
       ===================================================== */

    function openTargetFromHash() {

        const hash = window.location.hash;

        if (!hash || hash.length < 2) {
            return;
        }

        let targetId;

        try {
            targetId = decodeURIComponent(
                hash.slice(1)
            );

        } catch {
            targetId = hash.slice(1);
        }

        const target = document.getElementById(targetId);

        if (!target) {
            return;
        }

        let parent = target;

        while (
            parent &&
            parent !== courseContent
        ) {

            if (parent.matches("details")) {
                parent.hidden = false;
                parent.open = true;
            }

            parent = parent.parentElement;
        }

        window.setTimeout(() => {

            target.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });

        }, 100);
    }

    window.addEventListener(
        "hashchange",
        openTargetFromHash
    );

    /* =====================================================
       INICIALIZAÇÃO
       ===================================================== */

    restoreProgress();

    filterLessons();

    openTargetFromHash();

});
