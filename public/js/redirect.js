(async () => {
  const shortCode = new URLSearchParams(location.search).get('c');
  if (!shortCode) return fail('Missing short code.');

  const pageStep = window.CURRENT_PAGE_STEP || 1;

  let journeyId = sessionStorage.getItem('journeyId');
  let token = sessionStorage.getItem('token');
  let totalSteps = Number(sessionStorage.getItem('totalSteps') || 0);
  let currentStep = Number(sessionStorage.getItem('currentStep') || 1);

  if (!journeyId) {
    try {
      const res = await fetch('/api/journey/start', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ shortCode })
      });
      const data = await res.json();
      if (!res.ok) return fail(data.error || 'Unable to start.');

      journeyId = data.journeyId;
      token = data.token;
      totalSteps = data.totalSteps;
      currentStep = 1;

      sessionStorage.setItem('journeyId', journeyId);
      sessionStorage.setItem('token', token);
      sessionStorage.setItem('totalSteps', totalSteps);
      sessionStorage.setItem('currentStep', currentStep);

      if (pageStep !== 1) {
        window.location.replace(`/redirect1.html?c=${shortCode}`);
        return;
      }
    } catch (err) { 
      return fail('Network error. Please try again.'); 
    }
  } else {
    if (pageStep !== currentStep) {
       window.location.replace(`/redirect${currentStep}.html?c=${shortCode}`);
       return;
    }
  }

  await renderAd(currentStep);
  showPage();

  function setHTMLWithScripts(target, html) {
    target.innerHTML = html;
    const scripts = target.querySelectorAll('script');
    scripts.forEach(oldScript => {
      const newScript = document.createElement('script');
      Array.from(oldScript.attributes).forEach(attr => newScript.setAttribute(attr.name, attr.value));
      newScript.appendChild(document.createTextNode(oldScript.innerHTML));
      oldScript.parentNode.replaceChild(newScript, oldScript);
    });
  }

  async function renderAd(pageNum) {
    const adContainer = document.getElementById('adContainer');
    adContainer.innerHTML = '<div class="w-full h-full flex items-center justify-center bg-gray-100 text-gray-400 text-sm animate-pulse">Loading Ad...</div>';
    
    try {
      const res = await fetch(`/api/public/ad-placements/${pageNum}`);
      
      if (!res.ok) {
         adContainer.innerHTML = '<div class="w-full h-full flex items-center justify-center bg-gray-100 border border-gray-300 text-gray-500 text-sm pointer-events-none">Ad Space (Click Here)</div>';
         return;
      }
      
      const { html, enabled } = await res.json();
      
      if (enabled && html) {
        setHTMLWithScripts(adContainer, html);
      } else {
        adContainer.innerHTML = '<div class="w-full h-full flex items-center justify-center bg-gray-100 border border-gray-300 text-gray-500 text-sm pointer-events-none">Ad Space (Click Here)</div>';
      }
    } catch {
      adContainer.innerHTML = '<div class="w-full h-full flex items-center justify-center bg-gray-100 border border-gray-300 text-gray-500 text-sm pointer-events-none">Ad Space (Click Here)</div>';
    }
  }

  function showPage() {
    document.getElementById('statusCard').classList.add('hidden');
    document.getElementById('stepView').classList.remove('hidden');

    if (pageStep === 1) {
        setupLockedPage();
    } else {
        const midBtnContainer = document.getElementById('midBtnContainer');
        if (midBtnContainer) midBtnContainer.classList.add('hidden');
        startTimer();
    }
    
    window.scrollTo(0, 0);
  }

  function setupLockedPage() {
    const adContainer = document.getElementById('adContainer');
    const midBtnContainer = document.getElementById('midBtnContainer');
    const midBtn = document.getElementById('midBtn');
    const midMsg = document.getElementById('midMsg');
    const timerLoader = document.getElementById('timerLoader');
    const timerMessage = document.getElementById('timerMessage');
    const continueBtnContainer = document.getElementById('continueBtnContainer');

    midBtnContainer.classList.remove('hidden');
    midBtn.disabled = true;
    midBtn.innerHTML = '🔒 Click to Continue';
    midBtn.className = "w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-gray-400 text-white font-bold text-lg px-12 py-3 rounded-lg cursor-not-allowed transition-all";
    
    // 🔥 FIX YAHAN HAI: textContent ki jagah innerHTML use kiya aur color ko text-green-600 kiya
    midMsg.innerHTML = "Click on the Banner to unlock Continue Button / Continue Button बटन अनलॉक करने के लिए बैनर पर क्लिक करें <br> 👇👇👇";
    midMsg.className = "text-sm text-green-600 font-bold mb-2";
    
    timerLoader.classList.add('hidden');
    timerMessage.textContent = "";
    continueBtnContainer.classList.add('hidden');

    adContainer.classList.add('cursor-pointer', 'ring-4', 'ring-blue-400');
    adContainer.style.cursor = 'pointer';

    adContainer.onclick = function() {
        adContainer.onclick = null; 
        adContainer.classList.remove('cursor-pointer', 'ring-4', 'ring-blue-400');
        adContainer.style.cursor = 'default';

        midBtn.disabled = false;
        midBtn.innerHTML = '🔓 Click to Continue';
        midBtn.className = "pulse-btn w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-lg px-12 py-3 rounded-lg shadow-md transition-all";
        
        midMsg.innerHTML = "Button Unlocked! Click it to start the timer.";
        midMsg.className = "text-sm text-green-600 font-bold mb-2";
    };

    midBtn.onclick = function() {
        startTimer();
    };
  }

  function startTimer() {
    const midBtnContainer = document.getElementById('midBtnContainer');
    if (midBtnContainer) midBtnContainer.classList.add('hidden'); 
    
    const timerLoader = document.getElementById('timerLoader');
    const timerMessage = document.getElementById('timerMessage');
    const continueBtnContainer = document.getElementById('continueBtnContainer');
    const continueBtn = document.getElementById('continueBtn');

    timerLoader.classList.remove('hidden');
    timerLoader.classList.add('flex');
    timerMessage.textContent = "Please wait for the timer to finish.";
    timerMessage.className = "text-sm text-gray-500 font-normal mt-1";
    continueBtnContainer.classList.add('hidden');

    let timeLeft = 20;
    const countdownEl = document.getElementById('countdown');
    countdownEl.textContent = timeLeft;

    const timer = setInterval(() => {
      timeLeft--;
      countdownEl.textContent = timeLeft;
      
      if (timeLeft <= 0) {
        clearInterval(timer);
        timerLoader.classList.add('hidden');
        timerLoader.classList.remove('flex');
        
        timerMessage.textContent = "Scroll down and click on continue button.";
        timerMessage.className = "text-sm text-green-600 font-bold mt-1";
        
        continueBtnContainer.classList.remove('hidden');
        if (currentStep === totalSteps) {
          continueBtn.innerHTML = 'Unlock Final Page ➔';
        } else {
          continueBtn.innerHTML = 'Continue to Next Page ➔';
        }
      }
    }, 1000);

    continueBtn.onclick = advance;
  }

  async function advance() {
    const btn = document.getElementById('continueBtn');
    btn.disabled = true; 
    btn.innerHTML = 'Please wait…';

    try {
      const res = await fetch('/api/journey/continue', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ journeyId, token })
      });
      const data = await res.json();
      
      if (!res.ok) {
         if (res.status === 410 || res.status === 404) {
             sessionStorage.clear();
             window.location.replace(`/redirect1.html?c=${shortCode}`);
             return;
         }
         return fail(data.error || 'Unable to continue.');
      }

      if (data.done) {
        sessionStorage.clear(); 
        document.getElementById('stepView').classList.add('hidden');
        document.getElementById('statusCard').classList.remove('hidden');
        document.getElementById('statusCard').innerHTML = `
            <h1 class="text-[20px] font-bold text-green-600">Ads Completed!</h1>
            <p class="mt-2 text-sm text-gray-500">Taking you to final step...</p>
        `;
        setTimeout(() => {
          window.location.replace(`/landing.html?url=${encodeURIComponent(data.destinationUrl)}`);
        }, 800);

      } else {
        const nextPage = data.nextStep + 1;
        sessionStorage.setItem('token', data.token);
        sessionStorage.setItem('currentStep', nextPage);
        window.location.replace(`/redirect${nextPage}.html?c=${shortCode}`);
      }
    } catch { fail('Network error.'); }
  }

  function fail(msg) {
    document.getElementById('statusCard').classList.remove('hidden');
    document.getElementById('statusCard').innerHTML = `<h1 class="text-[20px] font-bold text-red-600">Error</h1><p class="mt-2 text-sm text-gray-500">${msg}</p>`;
    document.getElementById('stepView').classList.add('hidden');
  }
})();
