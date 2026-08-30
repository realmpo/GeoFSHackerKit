(function() {
    'use strict';

    function HackerKitSetThrust() {
        if (window.geofs && geofs.aircraft && geofs.aircraft.instance) {
            const inputField = document.getElementById("hacker-kit-thrust-multiplier");
            if (!inputField) return;

            let multiplier = parseFloat(inputField.value);
            if (isNaN(multiplier) || multiplier <= 0) {
                console.warn("► [Hacker Kit] Invalid thrust multiplier value.");
                return;
            }

            let ac = geofs.aircraft.instance;
            let engineFound = false;

            let partsContainer = ac.parts || 
                                 (ac.definition && ac.definition.parts) || 
                                 (ac.setup && ac.setup.parts);

            if (partsContainer) {
                let engineNames = ['engine', 'engine1', 'engine2', 'Prop', 'Engine_1', 'leftEngine', 'rightEngine', 'jet'];
                
                engineNames.forEach(name => {
                    if (partsContainer[name] && partsContainer[name].definition) {
                        partsContainer[name].definition.thrust *= multiplier;
                        if (partsContainer[name].definition.maxRPM) {
                            partsContainer[name].definition.maxRPM = 999999;
                        }
                        engineFound = true;
                    }
                });

                if (!engineFound) {
                    for (let partName in partsContainer) {
                        if (partName.toLowerCase().includes('engine') || partName.toLowerCase().includes('prop') || partName.toLowerCase().includes('thruster')) {
                            if (partsContainer[partName].definition) {
                                partsContainer[partName].definition.thrust *= multiplier;
                                if (partsContainer[partName].definition.maxRPM) {
                                    partsContainer[partName].definition.maxRPM = 999999;
                                }
                                engineFound = true;
                            }
                        }
                    }
                }
            }

            if (!engineFound && ac.engines && Array.isArray(ac.engines)) {
                ac.engines.forEach(eng => {
                    if (eng.thrust !== undefined) eng.thrust *= multiplier;
                    if (eng.definition && eng.definition.thrust) eng.definition.thrust *= multiplier;
                    engineFound = true;
                });
            }

            if (engineFound) {
                if (ac.definition && ac.definition.aerodynamics) {
                    ac.definition.aerodynamics.dragCoefficient = 0.001;
                    ac.definition.aerodynamics.stallAngle = 180;
                }
                
                if (window.Cesium && ac.rigidBody) {
                    let nativeMatrix = ac.rigidBody.getRotationMatrix || function() { return; };
                    ac.rigidBody.getRotationMatrix = function() {
                        let m = nativeMatrix.apply(this, arguments);
                        if (!m || m === 0 && m === 0) {
                            return;
                        }
                        return m;
                    };
                }@
            } else {
                alert("Hacker Kit: Could not automatically locate the engine structure on this aircraft.");
            }
        }
    }

    function createSideMenuPanel() {
        if (document.getElementById('hacker-kit-sidebar')) return;

        const panel = document.createElement('div');
        panel.id = 'hacker-kit-sidebar';
        panel.className = 'geofs-ui-panel geofs-left';
        
        panel.style.position = 'fixed';
        panel.style.top = '0px';
        panel.style.left = '-350px'; 
        panel.style.width = '320px'; 
        panel.style.height = 'calc(100% - 40px)'; 
        panel.style.background = 'rgba(25, 28, 30, 0.96)'; 
        panel.style.color = '#ffffff';
        panel.style.fontFamily = '"Roboto", "Helvetica", sans-serif';
        panel.style.boxShadow = '5px 0px 15px rgba(0,0,0,0.5)';
        panel.style.zIndex = '99999';
        panel.style.transition = 'left 0.25s ease-in-out'; 
        panel.style.padding = '20px';
        panel.style.boxSizing = 'border-box';

        panel.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid rgba(255,255,255,0.1); padding-bottom: 10px; margin-bottom: 15px;">
                <h3 style="margin: 0; font-size: 18px; font-weight: 500; letter-spacing: 0.5px;">Hacker Kit</h3>
                <span id="close-geofs-sidebar" style="cursor: pointer; font-size: 20px; color: #7d848c;">&times;</span>
            </div>
            <div style="font-size: 14px; color: #b0b5b9; line-height: 1.6;">
                <h4 style="margin: 0 0 10px 0; color: #ffffff;">Hacker Kit v1.0.0</h4>
                
                <div style="background: rgba(255,255,255,0.03); padding: 12px; border-radius: 4px; border: 1px solid rgba(255,255,255,0.08); margin-bottom: 15px;">
                  <label style="display: block; margin-bottom: 8px; font-weight: bold; color: #fff;">Thrust Multiplier</label>
                  <div style="display: flex; gap: 8px;">
                     <input id="hacker-kit-thrust-multiplier" type="number" value="10" style="width: 80px; padding: 4px; background: #111; color: #fff; border: 1px solid #444; border-radius: 2px;">
                     <button id="hacker-kit-set-thrust-btn" style="background-color: #1465e6; color: #ffffff; border: none; padding: 4px 12px; cursor: pointer; border-radius: 2px; font-weight: bold;">Multiply</button>
                  </div>
                </div>

                <div style="background: rgba(255,255,255,0.03); padding: 12px; border-radius: 4px; border: 1px solid rgba(255,255,255,0.08); margin-bottom: 15px;">
                  <label style="display: block; margin-bottom: 8px; font-weight: bold; color: #fff;">Gravity Control</label>
                  <div style="display: flex; gap: 8px; align-items: center;">
                     <input id="hacker-kit-gravity-slider" type="range" min="0" max="200" value="100" style="flex-grow: 1; cursor: pointer;">
                     <span id="gravity-val-readout" style="color: #fff; font-family: monospace; width: 45px; text-align: right;">100%</span>
                  </div>
                </div>
            </div>
        `;

        document.body.appendChild(panel);
        
        document.getElementById('close-geofs-sidebar').addEventListener('click', window.toggleMySideMenu);
        document.getElementById('hacker-kit-set-thrust-btn').addEventListener('click', HackerKitSetThrust);

        const gravitySlider = document.getElementById('hacker-kit-gravity-slider');
        const gravityReadout = document.getElementById('gravity-val-readout');
        
        gravitySlider.addEventListener('input', function() {
            let percentage = parseInt(gravitySlider.value);
            gravityReadout.innerText = percentage + "%";
            
            if (window.geofs && geofs.runway && geofs.runway.core) {
                let baseGravity = 9.80665; 
                let newGravityConstant = baseGravity * (percentage / 100);
                
                if (window.Cesium) {
                    geofs.runway.core.gravity = newGravityConstant;
                } else {
                    geofs.runway.core.gravityConstant = newGravityConstant;
                }
                console.log(`► [Hacker Kit] Environment Earth gravity constant set to: ${newGravityConstant} m/s²`);
            }
        });
    }

    window.toggleMySideMenu = function() {
        const panel = document.getElementById('hacker-kit-sidebar');
        if (!panel) return;

        const nativeChatBox = document.querySelector('.geofs-chat-window') || 
                              document.querySelector('.geofs-chat-messages') || 
                              document.querySelector('#geofs-chat');

        const isOpened = panel.style.left === '0px';

        if (nativeChatBox) {
            nativeChatBox.style.transition = 'transform 0.25s ease-in-out, left 0.25s ease-in-out';
        }

        if (!isOpened) {
            if (window.geofs && geofs.ui && typeof geofs.ui.closePanel === 'function') {
                geofs.ui.closePanel();
            }
            
            panel.style.left = '0px';

            if (nativeChatBox) {
                nativeChatBox.style.transform = 'translateX(330px)';
            }
            
            if (window.geofs && geofs.ui) {
                geofs.ui.activePanel = 'hacker-kit-sidebar';
            }
        } else {
            panel.style.left = '-350px';

            if (nativeChatBox) {
                nativeChatBox.style.transform = 'translateX(0px)';
            }

            if (window.geofs && geofs.ui && geofs.ui.activePanel === 'hacker-kit-sidebar') {
                geofs.ui.activePanel = null;
            }
        }
    };

    function injectMenuControllerLoop() {
        const bottomBar = document.querySelector('.geofs-ui-bottom');
        if (!bottomBar) return;

        const rowWrapper = bottomBar.querySelector('.geofs-ui-row') || 
                           bottomBar.querySelector('.geofs-ui-left') || 
                           bottomBar;

        if (document.getElementById('hacker-kit-button')) return;

        const addonButton = document.createElement('button');
        addonButton.id = 'hacker-kit-button';
        addonButton.innerText = 'HACKER KIT';
        addonButton.className = 'mdl-button mdl-js-button geofs-f-light geofs-clear-button';
        
addonButton.style.fontFamily = '"Roboto", "Helvetica", "Arial", sans-serif';addonButton.style.fontSize = '13px';addonButton.style.fontWeight = '700';addonButton.style.letterSpacing = '0.5px';addonButton.style.cursor = 'pointer';addonButton.style.background = 'none';addonButton.style.border = 'none';addonButton.style.height = '36px';addonButton.style.display = 'inline-block';addonButton.style.verticalAlign = 'middle';addonButton.style.transition = 'color 0.15s ease';addonButton.style.marginLeft = '15px';addonButton.style.marginRight = '15px';addonButton.style.setProperty('color', '#000000', 'important');addonButton.addEventListener('mouseenter', () => addonButton.style.setProperty('color', '#555555', 'important'));addonButton.addEventListener('mouseleave', () => addonButton.style.setProperty('color', '#000000', 'important'));addonButton.addEventListener('click', function(event) {event.preventDefault();event.stopPropagation();window.toggleMySideMenu();});const allElements = Array.from(rowWrapper.querySelectorAll('*'));const talkElement = allElements.find(el => el.innerText && el.innerText.trim() === 'TALK');if (talkElement) {const talkContainer = talkElement.closest('.geofs-ui-button') || talkElement.parentNode;talkContainer.parentNode.insertBefore(addonButton, talkContainer);} else {rowWrapper.appendChild(addonButton);}}if (window.geofs && geofs.ui) {const nativeClose = geofs.ui.closePanel;geofs.ui.closePanel = function() {const panel = document.getElementById('hacker-kit-sidebar');const nativeChatBox = document.querySelector('.geofs-chat-window') ||document.querySelector('.geofs-chat-messages') ||document.querySelector('#geofs-chat');if (panel && panel.style.left === '0px') {panel.style.left = '-350px';if (nativeChatBox) nativeChatBox.style.transform = 'translateX(0px)';}if (typeof nativeClose === 'function') nativeClose.apply(this, arguments);};}createSideMenuPanel();injectMenuControllerLoop();setInterval(injectMenuControllerLoop, 1000);})();
