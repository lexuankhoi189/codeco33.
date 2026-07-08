document.addEventListener('DOMContentLoaded', () => {
    
    // 1. Loading Screen Remove
    setTimeout(() => {
        document.getElementById('loading').classList.add('hide');
    }, 1500); // Hide after 1.5s

    // 2. Sticky Header change background on scroll
    const header = document.getElementById('header');
    
    window.addEventListener('scroll', () => {
        if (window.scrollY > 50) {
            header.classList.add('change');
        } else {
            header.classList.remove('change');
        }
    });

    // 3. Smooth Scroll for Nav Links & Active State
    const sections = document.querySelectorAll('section, footer');
    const navLinks = document.querySelectorAll('.nav-link');

    window.addEventListener('scroll', () => {
        let current = '';
        
        sections.forEach(section => {
            const sectionTop = section.offsetTop;
            if (scrollY >= (sectionTop - 300)) {
                current = section.getAttribute('id');
            }
        });

        navLinks.forEach(link => {
            link.classList.remove('active');
            if (link.getAttribute('href') === `#${current}`) {
                link.classList.add('active');
            }
        });
    });

    // 4. Scroll Reveal Animations (Fade Up & Fade In)
    const revealElements = document.querySelectorAll('.reveal-up, .reveal-fade');

    const revealOnScroll = () => {
        const windowHeight = window.innerHeight;
        const revealPoint = 100;

        revealElements.forEach(el => {
            const revealTop = el.getBoundingClientRect().top;
            if (revealTop < windowHeight - revealPoint) {
                el.classList.add('reveal-active');
            }
        });
    };

    window.addEventListener('scroll', revealOnScroll);
    
    // Trigger after loading screen
    setTimeout(() => {
        revealOnScroll();
    }, 1600);
    
    // 5. Basic Parallax for background images
    const parallaxBgs = document.querySelectorAll('.banner-slider');
    
    window.addEventListener('scroll', () => {
        let scrollPosition = window.pageYOffset;
        parallaxBgs.forEach(bg => {
            // Apply slow translation opposite to scroll
            bg.style.transform = `translateY(${scrollPosition * 0.3}px)`;
        });
    });

    // 6. Hero Slider Auto Play (Premium Fade with Progress)
    const slides = document.querySelectorAll('.slide');
    const currentSlideText = document.getElementById('current-slide');
    const progressBar = document.querySelector('.progress-bar');
    let currentSlide = 0;
    
    if (slides.length > 0) {
        setInterval(() => {
            // Remove 'prev' from all slides
            slides.forEach(s => s.classList.remove('prev'));
            
            // Current active becomes prev
            slides[currentSlide].classList.remove('active');
            slides[currentSlide].classList.add('prev');
            
            // Next becomes active
            currentSlide = (currentSlide + 1) % slides.length;
            slides[currentSlide].classList.add('active');
            
            // Update text indicator
            if(currentSlideText) {
                currentSlideText.textContent = currentSlide + 1;
            }
            
            // Restart progress bar animation
            if(progressBar) {
                progressBar.classList.remove('animate');
                void progressBar.offsetWidth; // trigger reflow
                progressBar.classList.add('animate');
            }
        }, 6000); // 6 seconds
    }

    // 7. Dynamic Map Background Interaction
    const pinsContainer = document.getElementById('mapPinsContainer');
    const svgLinesContainer = document.getElementById('mapLinesContainer');
    const adminToolbar = document.getElementById('adminToolbar');
    
    // Check Admin Mode
    let isAdmin = false;
    if (isAdmin && adminToolbar) {
        adminToolbar.style.display = 'flex';
    }

    // Fallback: Use a secret keyboard shortcut (Ctrl + M) to enable Admin Mode
    document.addEventListener('keydown', (e) => {
        if (e.ctrlKey && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'm') {
            e.preventDefault();
            isAdmin = true;
            if (adminToolbar) adminToolbar.style.display = 'flex';
            renderMap();
        }
    });

    // Dedicated Footer Admin Button
    const footerAdminBtn = document.getElementById('footerAdminBtn');
    if (footerAdminBtn) {
        footerAdminBtn.addEventListener('click', (e) => {
            e.preventDefault();
            isAdmin = !isAdmin;
            if (adminToolbar) adminToolbar.style.display = isAdmin ? 'flex' : 'none';
            renderMap();
            if (isAdmin) {
                document.getElementById('footprint')?.scrollIntoView({ behavior: 'smooth' });
            }
        });
    }

    function renderMap() {
        if (!pinsContainer || !svgLinesContainer) return;
        
        // Clear existing (keep defs in SVG)
        pinsContainer.innerHTML = '';
        const defs = svgLinesContainer.querySelector('defs');
        svgLinesContainer.innerHTML = '';
        if (defs) svgLinesContainer.appendChild(defs);

        if (typeof mapData !== 'undefined') {
            mapData.forEach(data => {
                // Render SVG Path
                if (data.svgPath) {
                    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
                    path.setAttribute('class', `animated-line ${data.delayClass || 'delay-1'}`);
                    path.setAttribute('stroke', 'url(#lineGrad)');
                    path.setAttribute('stroke-width', '2');
                    path.setAttribute('stroke-dasharray', '6,4');
                    path.setAttribute('fill', 'none');
                    path.setAttribute('d', data.svgPath);
                    path.setAttribute('data-id', data.id);
                    svgLinesContainer.appendChild(path);
                }

                // Render Pin
                const pin = document.createElement('div');
                pin.className = `map-pin has-modal ${data.isOrigin ? 'origin' : ''}`;
                pin.style.top = `${data.top}%`;
                pin.style.left = `${data.left}%`;
                pin.style.zIndex = data.isOrigin ? '10' : '5';
                
                pin.setAttribute('data-id', data.id);
                pin.innerHTML = `
                    <div class="pin-wrapper">
                        <div class="pin-marker"></div>
                        <div class="pin-dot"></div>
                    </div>
                    <span class="pin-label">${data.label || ''}</span>
                `;
                
                // Event listener for Drag & Drop and Click
                let isDragging = false;
                let startX, startY;
                let initialLeft, initialTop;

                pin.addEventListener('mousedown', (e) => {
                    if (!isAdmin) return;
                    e.preventDefault(); // Prevent text selection
                    isDragging = false;
                    startX = e.clientX;
                    startY = e.clientY;
                    initialLeft = parseFloat(data.left) || 50;
                    initialTop = parseFloat(data.top) || 50;

                    const mapContainer = document.querySelector('.map-container');
                    
                    const onMouseMove = (moveEvent) => {
                        const dx = moveEvent.clientX - startX;
                        const dy = moveEvent.clientY - startY;
                        
                        if (!isDragging && (Math.abs(dx) > 3 || Math.abs(dy) > 3)) {
                            isDragging = true;
                            pin.style.transition = 'none'; // Disable hover transition during drag
                        }
                        
                        if (isDragging) {
                            const rect = mapContainer.getBoundingClientRect();
                            const deltaLeft = (dx / rect.width) * 100;
                            const deltaTop = (dy / rect.height) * 100;
                            
                            data.left = initialLeft + deltaLeft;
                            data.top = initialTop + deltaTop;
                            
                            pin.style.left = `${data.left}%`;
                            pin.style.top = `${data.top}%`;
                            
                            // Live update SVG line if exists
                            if (data.svgPath && !data.isOrigin) {
                                const curLeft = data.left * 10;
                                const curTop = data.top * 10;
                                data.svgPath = `M 650,240 Q ${(650+curLeft)/2},${(240+curTop)/2} ${curLeft},${curTop}`;
                                
                                const path = svgLinesContainer.querySelector(`path[data-id="${data.id}"]`);
                                if (path) {
                                    path.setAttribute('d', data.svgPath);
                                }
                            }
                        }
                    };

                    const onMouseUp = () => {
                        document.removeEventListener('mousemove', onMouseMove);
                        document.removeEventListener('mouseup', onMouseUp);
                        if (isDragging) {
                            pin.style.transition = ''; // Restore hover transition
                        }
                    };

                    document.addEventListener('mousemove', onMouseMove);
                    document.addEventListener('mouseup', onMouseUp);
                });

                pin.addEventListener('click', (e) => {
                    if (isAdmin) {
                        e.stopPropagation();
                        if (!isDragging) {
                            openAdminModal(data);
                        }
                    } else {
                        updateMapContent(data);
                    }
                });

                pinsContainer.appendChild(pin);
            });
        }
    }

    const dynImg = document.getElementById('dyn-img');
    const dynTitle = document.getElementById('dyn-title');
    const dynDesc = document.getElementById('dyn-desc');

    function updateMapContent(data) {
        if (dynTitle) dynTitle.style.opacity = '0';
        if (dynDesc) dynDesc.style.opacity = '0';
        if (dynImg) dynImg.style.opacity = '0';
        
        setTimeout(() => {
            if (dynTitle) dynTitle.textContent = data.title;
            if (dynDesc) dynDesc.textContent = data.desc;
            if (dynImg && data.img) dynImg.src = data.img;

            if (dynTitle) dynTitle.style.opacity = '1';
            if (dynDesc) dynDesc.style.opacity = '1';
            if (dynImg) dynImg.style.opacity = '1';
        }, 300);
    }

    // Admin Logic
    const adminModal = document.getElementById('adminModal');
    const exportModal = document.getElementById('exportModal');
    let editingPin = null;

    function openAdminModal(data) {
        editingPin = data;
        document.getElementById('editPinId').value = data.id || '';
        document.getElementById('editLabel').value = data.label || '';
        document.getElementById('editTitle').value = data.title || '';
        document.getElementById('editDesc').value = data.desc || '';
        document.getElementById('editImg').value = data.img || '';
        document.getElementById('editLeft').value = data.left || 0;
        document.getElementById('editTop').value = data.top || 0;
        adminModal.style.display = 'flex';
    }

    const adminAddBtn = document.getElementById('adminAddBtn');
    const adminCloseBtn = document.getElementById('adminCloseBtn');
    const adminSaveBtn = document.getElementById('adminSaveBtn');

    if (adminSaveBtn) {
        adminSaveBtn.addEventListener('click', () => {
            saveDataToFile();
        });
    }

    if (adminAddBtn) {
        adminAddBtn.addEventListener('click', () => {
            // Create a new pin
            const newPin = {
                id: 'pin_' + Date.now(),
                title: "Dự án mới",
                label: "Tỉnh mới",
                desc: "Mô tả dự án",
                img: "assets/service-giam-sat.png",
                top: 50,
                left: 50,
                svgPath: "M 650,240 Q 600,300 500,500",
                delayClass: "delay-1"
            };
            mapData.push(newPin);
            renderMap();
            openAdminModal(newPin);
        });
    }
    
    if (adminCloseBtn) {
        adminCloseBtn.addEventListener('click', () => {
            isAdmin = false;
            adminToolbar.style.display = 'none';
            renderMap();
        });
    }

    document.getElementById('btnCancelEdit')?.addEventListener('click', () => {
        adminModal.style.display = 'none';
        editingPin = null;
    });

    document.getElementById('btnSavePin')?.addEventListener('click', () => {
        if (editingPin) {
            editingPin.label = document.getElementById('editLabel').value;
            editingPin.title = document.getElementById('editTitle').value;
            editingPin.desc = document.getElementById('editDesc').value;
            editingPin.img = document.getElementById('editImg').value;
            editingPin.left = parseFloat(document.getElementById('editLeft').value);
            editingPin.top = parseFloat(document.getElementById('editTop').value);
            
            // Auto update SVG line
            const curLeft = editingPin.left * 10;
            const curTop = editingPin.top * 10;
            editingPin.svgPath = `M 650,240 Q ${(650+curLeft)/2},${(240+curTop)/2} ${curLeft},${curTop}`;
        }
        adminModal.style.display = 'none';
        renderMap();
        saveDataToFile();
    });

    document.getElementById('btnDeletePin')?.addEventListener('click', () => {
        if (editingPin && confirm("Bạn có chắc chắn muốn xóa dự án này?")) {
            const idx = mapData.findIndex(p => p.id === editingPin.id);
            if (idx > -1) mapData.splice(idx, 1);
            adminModal.style.display = 'none';
            renderMap();
            saveDataToFile();
        }
    });

    async function saveDataToFile() {
        const fileContent = "const mapData = " + JSON.stringify(mapData, null, 4) + ";";
        try {
            // Modern browsers: ask user to save file directly
            const handle = await window.showSaveFilePicker({
                suggestedName: 'data.js',
                types: [{ description: 'JavaScript File', accept: {'text/javascript': ['.js']} }],
            });
            const writable = await handle.createWritable();
            await writable.write(fileContent);
            await writable.close();
            alert('Cập nhật thành công! Hệ thống đã ghi đè trực tiếp vào file data.js.');
        } catch (err) {
            if (err.name !== 'AbortError') {
                // Fallback for older browsers: download the file
                const blob = new Blob([fileContent], { type: "text/javascript" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = "data.js";
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
                
                if (exportModal) exportModal.style.display = 'flex';
            }
        }
    }

    // Initial render
    renderMap();

    // 8. About Section Image Slider (Draggable + Auto Play)
    const aboutSlider = document.getElementById('aboutSlider');
    if (aboutSlider) {
        let isDown = false;
        let startX;
        let scrollLeft;
        
        aboutSlider.addEventListener('mousedown', (e) => {
            isDown = true;
            aboutSlider.classList.add('active');
            startX = e.pageX - aboutSlider.offsetLeft;
            scrollLeft = aboutSlider.scrollLeft;
        });
        aboutSlider.addEventListener('mouseleave', () => {
            isDown = false;
            aboutSlider.classList.remove('active');
        });
        aboutSlider.addEventListener('mouseup', () => {
            isDown = false;
            aboutSlider.classList.remove('active');
        });
        aboutSlider.addEventListener('mousemove', (e) => {
            if (!isDown) return;
            e.preventDefault();
            const x = e.pageX - aboutSlider.offsetLeft;
            const walk = (x - startX) * 2; // scroll-fast
            aboutSlider.scrollLeft = scrollLeft - walk;
        });

        // Auto play slider
        setInterval(() => {
            if(!isDown) {
                // If reached the end, scroll back to start, else scroll to next slide
                if (aboutSlider.scrollLeft + aboutSlider.clientWidth >= aboutSlider.scrollWidth - 10) {
                    aboutSlider.scrollTo({ left: 0, behavior: 'smooth' });
                } else {
                    aboutSlider.scrollBy({ left: aboutSlider.clientWidth, behavior: 'smooth' });
                }
            }
        }, 3000);

        // Nav Buttons Logic
        const aboutPrev = document.getElementById('aboutPrev');
        const aboutNext = document.getElementById('aboutNext');

        if (aboutPrev) {
            aboutPrev.addEventListener('click', () => {
                // If at start, scroll to end, else scroll left
                if (aboutSlider.scrollLeft <= 10) {
                    aboutSlider.scrollTo({ left: aboutSlider.scrollWidth, behavior: 'smooth' });
                } else {
                    aboutSlider.scrollBy({ left: -aboutSlider.clientWidth, behavior: 'smooth' });
                }
            });
        }

        if (aboutNext) {
            aboutNext.addEventListener('click', () => {
                if (aboutSlider.scrollLeft + aboutSlider.clientWidth >= aboutSlider.scrollWidth - 10) {
                    aboutSlider.scrollTo({ left: 0, behavior: 'smooth' });
                } else {
                    aboutSlider.scrollBy({ left: aboutSlider.clientWidth, behavior: 'smooth' });
                }
            });
        }
    }

    // 9. Music Player Full-Width Glowing Wave Logic
    const canvas = document.getElementById('waveCanvas');
    if (canvas) {
        const ctx = canvas.getContext('2d');
        let width = canvas.width = canvas.offsetWidth;
        let height = canvas.height = canvas.offsetHeight;
        let time = 0;
        let isPlaying = false;
        
        window.addEventListener('resize', () => {
            width = canvas.width = canvas.offsetWidth;
            height = canvas.height = canvas.offsetHeight;
        });

        let audioCtx, analyser, source, dataArray;
        let audioInitialized = false;

        window.initAudio = function() {
            if (audioInitialized) return;
            
            // If running locally, Web Audio API creates CORS errors and mutes the audio element entirely.
            // We must skip it and use the simulated visualizer locally.
            if (window.location.protocol === 'file:') {
                audioInitialized = true;
                return;
            }

            try {
                audioCtx = new (window.AudioContext || window.webkitAudioContext)();
                analyser = audioCtx.createAnalyser();
                analyser.fftSize = 256;
                source = audioCtx.createMediaElementSource(bgMusic);
                source.connect(analyser);
                analyser.connect(audioCtx.destination);
                dataArray = new Uint8Array(analyser.frequencyBinCount);
                audioInitialized = true;
            } catch (e) {
                console.log("AudioContext init failed (often due to local file restrictions):", e);
            }
        };

        function drawVisualizer() {
            ctx.clearRect(0, 0, width, height);
            
            if (audioInitialized && isPlaying && analyser && dataArray) {
                analyser.getByteFrequencyData(dataArray);
            }
            
            const barWidth = 12;
            const gap = 4;
            const barCount = Math.floor(width / (barWidth + gap));
            const segmentHeight = 4;
            const segmentGap = 2;
            
            // Check if CORS blocked the audio data (all zeros)
            let isMuted = true;
            if (dataArray && isPlaying) {
                for (let i = 0; i < dataArray.length; i++) {
                    if (dataArray[i] > 0) { isMuted = false; break; }
                }
            }

            for (let i = 0; i < barCount; i++) {
                let amplitude = 0;
                
                if (audioInitialized && !isMuted && isPlaying) {
                    // Real audio data mapping
                    const dataIndex = Math.floor((i / barCount) * (dataArray.length * 0.7)); 
                    amplitude = dataArray[dataIndex] / 255;
                } else if (isPlaying) {
                    // Fallback simulated EQ: makes each bar bounce independently to look like real music
                    let nx = i / barCount;
                    
                    // Create independent, chaotic movement for EACH bar
                    let phase1 = i * 0.7;
                    let phase2 = i * 11.3;
                    let bounce1 = Math.pow(Math.sin(time * 4 + phase1), 2);
                    let bounce2 = Math.pow(Math.sin(time * 7 + phase2), 4);
                    
                    // Occasional global beat pulse for all bars
                    let globalBeat = Math.pow(Math.sin(time * 2.5), 8) * 0.5; 
                    
                    // Bass (left) is usually higher than treble (right)
                    let freqWeight = 1.0 - (nx * 0.5); 
                    
                    let rawAmp = (bounce1 * 0.5 + bounce2 * 0.5 + globalBeat) * freqWeight;
                    
                    let envelope = Math.sin(nx * Math.PI);
                    amplitude = Math.max(0.05, rawAmp * envelope);
                } else {
                    // Resting state
                    let nx = i / barCount;
                    let envelope = Math.sin(nx * Math.PI);
                    amplitude = 0.05 * envelope;
                }
                
                // Exponential scaling for punchier beats
                let targetHeight = Math.pow(amplitude, 1.5) * height;
                if (targetHeight < 10) targetHeight = 10;
                
                // Rainbow color mapping
                const hue = (i / barCount) * 360;
                
                const numSegments = Math.floor(targetHeight / (segmentHeight + segmentGap));
                const startX = (width - barCount * (barWidth + gap)) / 2; // Center horizontally
                const x = startX + i * (barWidth + gap);
                
                for (let s = 0; s < numSegments; s++) {
                    const y = height - (s + 1) * (segmentHeight + segmentGap);
                    
                    let opacity = 0.4 + (s / numSegments) * 0.6;
                    ctx.fillStyle = `hsla(${hue}, 100%, 60%, ${opacity})`;
                    ctx.fillRect(x, y, barWidth, segmentHeight);
                    
                    if (s === numSegments - 1) {
                        ctx.shadowBlur = 15;
                        ctx.shadowColor = `hsl(${hue}, 100%, 50%)`;
                        ctx.fillRect(x, y, barWidth, segmentHeight);
                        ctx.shadowBlur = 0;
                    }
                }
            }
            
            time += 0.05;
            requestAnimationFrame(drawVisualizer);
        }
        
        drawVisualizer();
        
        const musicToggle = document.getElementById('musicToggle');
        const playIcon = document.getElementById('playIcon');
        const bgMusic = document.getElementById('bgMusic');
        const progressContainer = document.getElementById('progressContainer');
        const progressBar = document.getElementById('progressBar');
        const currentTimeEl = document.getElementById('currentTime');
        const durationEl = document.getElementById('duration');

        // Helper to format time
        function formatTime(seconds) {
            if (isNaN(seconds)) return "0:00";
            const min = Math.floor(seconds / 60);
            const sec = Math.floor(seconds % 60);
            return `${min}:${sec < 10 ? '0' : ''}${sec}`;
        }

        if (bgMusic) {
            // Update progress bar
            bgMusic.addEventListener('timeupdate', () => {
                if (bgMusic.duration) {
                    const progressPercent = (bgMusic.currentTime / bgMusic.duration) * 100;
                    if (progressBar) progressBar.style.width = `${progressPercent}%`;
                    if (currentTimeEl) currentTimeEl.textContent = formatTime(bgMusic.currentTime);
                }
            });

            // Set total duration when loaded
            bgMusic.addEventListener('loadedmetadata', () => {
                if (durationEl) durationEl.textContent = formatTime(bgMusic.duration);
            });

            // Click on progress bar to seek
            if (progressContainer) {
                progressContainer.addEventListener('click', (e) => {
                    const width = progressContainer.clientWidth;
                    const clickX = e.offsetX;
                    if (bgMusic.duration) {
                        bgMusic.currentTime = (clickX / width) * bgMusic.duration;
                    }
                });
            }
        }

        if (musicToggle) {
            musicToggle.addEventListener('click', () => {
                if (!audioInitialized) {
                    window.initAudio();
                }
                
                if (isPlaying) {
                    if(bgMusic) bgMusic.pause();
                    playIcon.classList.remove('fa-pause');
                    playIcon.classList.add('fa-play');
                    isPlaying = false;
                } else {
                    if (audioCtx && audioCtx.state === 'suspended') {
                        audioCtx.resume();
                    }
                    if(bgMusic) {
                        bgMusic.play().catch(e => console.log("No audio file found, simulating playback."));
                    }
                    playIcon.classList.remove('fa-play');
                    playIcon.classList.add('fa-pause');
                    isPlaying = true;
                }
            });
        }
    }
});
