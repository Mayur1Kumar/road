//#region "Variable"
var adSpotInterstitial = "73vh6jqt";
var adSpotRewardedVideo = "14ijzl8t";
var packageName = "com.kaifoundry.roadracerSP";
var isAdReady = false;
var isRVReady = false;
// Expose readiness globally for app.js polling
window.isAdReady = false;
window.isRVReady = false;

var banner_ZoneKey = "b1nk5ev6";
var bannerPackageName = "com.kaifoundry.roadracerSP";

//#endregion


console.log("Jiogames: Initialized SDK!");
function postScore(score) {
    console.log("Jiogames: postScore() ",score);
    if(!score){
            console.log("Jiogames: postScore() no value ",score);
    }
    // window.topScore is integer
    if  (window.DroidHandler) {
        window.DroidHandler.postScore(score);
    }
}

function cacheAdMidRoll(adKeyId, source) {
    if(!adKeyId || !source){
        adKeyId? null: (console.log("Jiogames: cacheAdMidRoll() no adKeyId to cacheAd ",adKeyId));
        source? null : (console.log("Jiogames: cacheAdMidRoll() no source to cacheAd ",source));
        return;
    }
    if (window.DroidHandler) {
        window.DroidHandler.cacheAd(adKeyId, source);
    }
}

function showAdMidRoll(adKeyId, source) {
    if(!adKeyId || !source){
        adKeyId? null: (console.log("Jiogames: showAdMidRoll() no adKeyId to showAd ",adKeyId));
        source? null : (console.log("Jiogames: showAdMidRoll() no source to showAd ",source));
        return;
    }
    if (window.DroidHandler) {
        window.DroidHandler.showAd(adKeyId, source);
    }
}

function cacheAdRewardedVideo(adKeyId, source) {
    if (!adKeyId || !source) {
        adKeyId ? null : (console.log("Jiogames: cacheAdRewardedVideo() no adKeyId to cacheAd ", adKeyId));
        source ? null : (console.log("Jiogames: cacheAdRewardedVideo() no source to cacheAd ", source));
        return;
    }
    if (window.DroidHandler) {
        window.DroidHandler.cacheAdRewarded(adKeyId, source);    
    }
}

function showAdRewardedVideo(adKeyId, source) {
    if (!adKeyId || !source) {
        adKeyId ? null : (console.log("Jiogames: showAdRewardedVideo() no adKeyId to showAd ", adKeyId));
        source ? null : (console.log("Jiogames: showAdRewardedVideo() no source to showAd ", source));
        return;
    }
    if (window.DroidHandler) {
        window.DroidHandler.showAdRewarded(adKeyId, source);
    }
}

function getUserProfile() {
    console.log("Jiogames: getUserProfile called");
    if (window.DroidHandler) {
        window.DroidHandler.getUserProfile();
    }
}


window.onAdPrepared = function (adSpotKey) {
    console.log("JioGames: onAdPrepared "+adSpotKey.toString());
    if (adSpotKey == adSpotInterstitial) {
        isAdReady = true; window.isAdReady = true;
        console.log("JioGames: onAdPrepared MidRoll " + isAdReady);
    }
    if (adSpotKey == adSpotRewardedVideo) {
        isRVReady = true; window.isRVReady = true;
        console.log("JioGames: onAdPrepared RewardedVideo " + isRVReady);
    }
};

window.onAdClosed = function (data, pIsVideoCompleted, pIsEligibleForReward) {
    var localData = data.split(",");
    var adSpotKey = data;
    var isVideoCompleted = pIsVideoCompleted;
    var isEligibleForReward = pIsEligibleForReward;

    if (localData != null && localData.length > 1) {
        adSpotKey = localData[0].trim();
        isVideoCompleted = Boolean(localData[1].trim());
        isEligibleForReward = Boolean(localData[2].trim());
    }
    console.log("JioGames: onAdClosed "+data.toString(), "localData "+localData[0]+" "+localData[1]+" "+localData[2]);

    if (adSpotKey == adSpotInterstitial) { 
        isAdReady = false; 
        window.isAdReady = false; 
        console.log("JioGames: onAdClose MidRoll " + isAdReady);

        // If we came from a \"go to home\" action, navigate home instead of showing game over
        if (window._rrn_pendingNavigation === 'home') {
            window._rrn_pendingNavigation = null;
            try {
                if (typeof window.rrnGoToHomeFromGame === 'function') {
                    window.rrnGoToHomeFromGame();
                }
            } catch(e) {
                console.warn('JioGames: Failed to go home after midroll', e);
            }
        } else {
            // Normal flow (game over / continue): show game over popup
            try {
                if (typeof window.showGameOverPopup === 'function') {
                    const finalScore = window._rrn_lastScore || 0;
                    window.showGameOverPopup(finalScore);
                }
            } catch(e) { 
                console.warn('JioGames: Failed to show game over popup after midroll', e); 
            }
        }
    }
    if (adSpotKey == adSpotRewardedVideo) { 
        isRVReady = false; 
        window.isRVReady = false; 
        console.log("JioGames: onAdClose RewardedVideo " + isRVReady);
        
        if (isEligibleForReward) {
            GratifyReward();
        } else {
            // If reward not eligible, still return to game (but without reward)
            try {
                if (typeof window.grantRewardContinue === 'function') {
                    window.grantRewardContinue();
                }
            } catch(e) { 
                console.warn('JioGames: Failed to continue after rewarded ad', e); 
            }
        }
    }
    // NOTE: Per latest requirement, do NOT call gameCacheAd() on ad close.
    // Ads are cached only when (re)starting the game from Start().
};

window.onAdFailedToLoad = function (data, pDescription){
    var localData = data.split(",");
    var adSpotKey = data;
    var description = pDescription;

    if (localData != null && localData.length > 1) {
        adSpotKey = localData[0].trim();
        description = localData[1].trim();
    }

    console.log("JioGames: onAdFailedToLoad "+data.toString()+" localData "+localData[0]+" "+localData[1]);
    
    if (adSpotKey == adSpotInterstitial) { isAdReady = false; window.isAdReady = false; console.log("JioGames: onAdFailedToLoad MidRoll " + isAdReady+" description "+description); }
    if (adSpotKey == adSpotRewardedVideo) { isRVReady = false; window.isRVReady = false; console.log("JioGames: onAdFailedToLoad RewardedVideo " + isRVReady+" description "+description); }   
};


window.onAdClick = function (adSpotKey) {};
window.onAdMediaCollapse = function (adSpotKey) {};
window.onAdMediaExpand = function (adSpotKey) {};
window.onAdMediaStart = function (adSpotKey) {};
window.onAdRefresh = function (adSpotKey) {};
window.onAdRender = function (adSpotKey) {};
window.onAdRender = function (adSpotKey) {};
window.onAdReceived = function (adSpotKey) {};
window.onAdSkippable = function (adSpotKey) {};
window.onAdView = function (adSpotKey) {};

window.onUserProfileResponse = function(message)
{
// Sample JSON which will receive in response to getUserProfile()
// {gamer_id: 'T9EMNU++dbtW0sdadgo83m795flags/8WaOZjdJa4x8=', gamer_name: 'Player19998', gamer_avatar_url: 'https://jiogames.net/profile_images', device_type: 'sp', dob: null}
    const obj = JSON.parse(message);
    console.log("gamer_id "+obj.gamer_id);
    console.log("gamer_name "+obj.gamer_name);
    console.log("gamer_avatar_url "+obj.gamer_avatar_url);
    console.log("device_type "+obj.device_type);
    console.log("dob "+obj.dob);
    // console.log("JioGames: onUserProfileResponse "+[JSON.stringify(message)]);
};

window.onClientPause = function () {
    console.log("JioGames: onClientPause called");
     window.pauseMusic();
};

window.onClientResume = function () {
    console.log("JioGames: onClientResume called");
     window.resumeMusic();
};


function GratifyReward() {
    console.log("JioGames: GratifyReward - User watched rewarded ad successfully!");
    // Give reward: 1 Nitro (like Pacman gives extra life)
    try {
        // Direct call to grant reward (no typeof check like Space Battle/Pacman)
        window.grantRewardNitro();
        console.log("JioGames: Reward granted - 1 Nitro given!");
    } catch(e) { 
        console.error("JioGames: Error granting reward:", e);
    }
};

function cacheAd() {
    console.log("JioGames: cacheAd called");
    if (!isAdReady) {
        cacheAdMidRoll(adSpotInterstitial, packageName);
    }
}
function cacheAdRewarded() {
    console.log("JioGames: cacheAdRewarded called");
    if (!isRVReady) {
        cacheAdRewardedVideo(adSpotRewardedVideo, packageName);
    }    
}
function showAd() {
    console.log("JioGames: showAd called");
    if (isAdReady) {
        showAdMidRoll(adSpotInterstitial, packageName);
    }
}
function showAdRewarded() {
    console.log("JioGames: showAdRewarded called");
    if (isRVReady) {
        showAdRewardedVideo(adSpotRewardedVideo, packageName);
        
        /******* CHEAT *******/
//         window.onAdMediaEnd(adSpotRewardedVideo, true, 1);
//         window.onAdClosed(adSpotRewardedVideo, true, true);
        /******* CHEAT *******/
    }
}

function gameCacheAd() {
    console.log("JioGames: gameCacheAd called");
    cacheAd();
	setTimeout(function(){
		cacheAdRewarded();
	}, 5000);
}


// Banner ad impliment code
function loadBanner() {
    console.log("JioGames: loadBanner called");
	if (window.DroidHandler) {
        window.DroidHandler.postMessage('{"key":"getUserProperties"}');
    }
    else{
        window.onUserPropertiesResponse(JSON.parse('{"detail":{"uid":"","ifa":""}}'));
    }
}

window.onUserPropertiesResponse = function(message)
{
    console.log("JioGames: onUserPropertiesResponse "+[JSON.stringify(message)]);
    const obj = JSON.parse(JSON.stringify(message));

    var element = document.createElement("div");
    element.id = 'bannercontainer';
    element.style.position = 'absolute';
    element.style.width = 'fit-content';
    element.style.height = 'fit-content';
    element.style.left = "50%";
    element.style.bottom = '0%';
    element.style.transform = 'translateX(-50%)';
    element.style.backgroundPosition = 'center center';
    element.style.backgroundRepeat = 'no-repeat';
	element.style.zIndex = "9999";
    
    document.body.appendChild(element);
    
    var script = document.createElement('script');
    script.src = 'https://jioadsweb.akamaized.net/jioads/websdk/default/stable/v2/jioAds.js';

    script.onload = () => {
        callback_Banner();
        banner_Configuration(obj);
    };

    try {
        showBanner();
    } catch (e) {
        console.warn("JioGames: showBanner call failed to load:", e);
        setTimeout(() => {
            try {
                showBanner();
            } catch (e) {}
        }, 500);
    }

    script.onerror = () => {
        console.log('Error occurred while loading script');
    };

    document.body.appendChild(script);
}

function setTopBanner(){
    console.log("JioGames: setTopBanner");
    var element = document.getElementById('bannercontainer');
    element.style.removeProperty('bottom');
    element.style.top = '0%';
}

function setBottomBanner(){
    console.log("JioGames: setBottomBanner");
    var element = document.getElementById('bannercontainer');
    element.style.removeProperty('top');
    element.style.bottom = '0%'
}

function banner_Configuration(obj){
    console.log("JioGames: banner_Configuration IFA : " , obj.detail.ifa);
    console.log("JioGames: banner_Configuration UID : " , obj.detail.uid);
    JioAds.setConfiguration({
        endpoint: "jioads",
        clkSelf: true,
        reqType: "prod", //stg, prod
        logLevel: 1,
		ifa: obj.detail.ifa,
		uid: obj.detail.uid,
        adRequestTimeout: 6000,
        adRenderingTimeout: 5000
    });
}

function showBanner() {
    console.log("JioGames: showBanner");
    document.getElementById("bannercontainer").innerHTML = `<ins id="uid1" data-adspot-key=${banner_ZoneKey} data-source=${bannerPackageName} data-ad-sizes="320x50"></ins>`;
    setBottomBanner();
}

function showNativeBanner() {
    console.log("JioGames: showNativeBanner");
    document.getElementById("bannercontainer").innerHTML = `<ins id="uid1" data-adspot-key=${banner_ZoneKey} data-source=${bannerPackageName} data-ad-sizes="300x250"></ins>`;
    
    var element = document.getElementById('bannercontainer');
    element.style.removeProperty('top');
    element.style.removeProperty('bottom');
}

function hideBanner() {
    console.log("JioGames: hideBanner");
    document.getElementById("bannercontainer").innerHTML = '';
}

function callback_Banner(){
    JioAds.onAdFailedToLoad = function(placementId, options) {
        console.log ("JioGames: onAdFailedToLoad "+placementId+" options "+JSON.stringify(options));
    };
    JioAds.onAdPrepared = function(placementId, adUxType) {
        console.log ("JioGames: onAdPrepared "+placemenId);
    };
    JioAds.onAdRender = function(placementId) {
        console.log ("JioGames: onAdRender "+placementId);
    };
    JioAds.onAdChange = function(placementId, options) {
        console.log ("JioGames: onAdChange "+placementId);
    };
    JioAds.onAdClosed = function(placementId, isVideoCompleted, reward) {
        console.log ("JioGames: onAdClosed "+placementId);
    };
    JioAds.onAdClicked = function(placementId, url) {
        console.log ("JioGames: onAdClicked "+placementId + " URL : " +url);
        window.DroidHandler.postMessage('{"key":"openLink","value":{"url":"' + url + '"}}');
    };
    JioAds.onAdMediaStart = function(placementId) {
        console.log ("JioGames: onAdMediaStart "+placementId);
    };
    JioAds.onAdProgress = function(placementId, quartileInfo) {
        console.log ("JioGames: onAdProgress "+placementId);
    };
    JioAds.onAdMediaEnd = function(placementId, reward) {
        console.log ("JioGames: onAdMediaEnd "+placementId);
    };
    JioAds.onAdRefresh = function(placementId, options) {
        console.log ("JioGames: onAdRefresh "+placementId);
    };
    JioAds.onAdSkippable = function(placementId, options) {
        console.log ("JioGames: onAdSkippable "+placementId);
    };
    JioAds.onAdsReceived = function(placementId, ads) {
        console.log ("JioGames: onAdsReceived "+placementId);
    };
    JioAds.onAdDuration = function(placementId, adDuration) {
        console.log ("JioGames: onAdDuration "+placementId);
    };
}
