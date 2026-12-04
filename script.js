// =====================================================

// GTA 6 CARDEX - CLOUD EDITION

// Supabase + Owner Login + Public Viewer + Local Backup

// =====================================================



// ---------------- CONFIGURATION ----------------



const STORAGE_KEY = "viceCityCars";

const OVERRIDES_KEY = "viceCityCarOverrides";

const DELETED_KEY = "viceCityDeletedCars";



const MIGRATION_KEY = "viceCityCloudMigrationV1";



const MAP_IMAGE = "assets/maps/cardex-map.jpg";

const STORAGE_BUCKET = "car-images";



// Only this Supabase account can manage vehicles.

const OWNER_USER_ID = "1190bb50-55b8-41c5-a38d-f63763fbf7e1";





// ---------------- GLOBAL VARIABLES ----------------



let map;

let allCars = [];

let carMarkers = [];



let pickingLocation = false;

let editingCarId = null;

let editingCarIsBase = false;



let currentUser = null;

let cloudReady = false;



let mapImageWidth = 1000;

let mapImageHeight = 1000;



const supabaseClient = window.supabaseClient;





// ---------------- INITIAL CHECK ----------------



if (!supabaseClient) {

    alert("Supabase configuration could not be loaded. Check supabase-config.js.");

    throw new Error("Supabase client is missing.");

}





// ---------------- HTML SECURITY ----------------



function escapeHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, character => ({

        "&": "&amp;",

        "<": "&lt;",

        ">": "&gt;",

        '"': "&quot;",

        "'": "&#39;"

    })[character]);

}





// ---------------- LOCAL STORAGE ----------------



function getSavedCars() {

    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");

}



function getOverrides() {

    return JSON.parse(localStorage.getItem(OVERRIDES_KEY) || "{}");

}



function getDeletedCars() {

    return JSON.parse(localStorage.getItem(DELETED_KEY) || "[]");

}





// ---------------- MAP IMAGE ----------------



function loadMapImage() {

    return new Promise((resolve, reject) => {

        const image = new Image();



        image.onload = () => {

            resolve({

                width: image.naturalWidth,

                height: image.naturalHeight

            });

        };



        image.onerror = () => {

            reject(new Error("Could not load cardex-map.jpg"));

        };



        image.src = MAP_IMAGE;

    });

}





// ---------------- MAP COORDINATES ----------------



function getMapPosition(position) {

    const [y, x] = position;



    return [

        (y / 1000) * mapImageHeight,

        (x / 1000) * mapImageWidth

    ];

}





// ---------------- OWNER ACCESS ----------------



function isOwner() {

    return Boolean(

        currentUser &&

        currentUser.id === OWNER_USER_ID

    );

}





// ---------------- DYNAMIC LOGIN CONTROLS ----------------



function createOwnerControls() {



    const headerActions = document.querySelector(".header-actions");



    if (!headerActions) return;



    let loginButton = document.getElementById("ownerLoginBtn");



    if (!loginButton) {

        loginButton = document.createElement("button");

        loginButton.id = "ownerLoginBtn";

        loginButton.className = "add-car-btn";

        loginButton.style.marginRight = "10px";



        headerActions.prepend(loginButton);

    }



    loginButton.textContent = isOwner() ? "LOG OUT" : "OWNER LOGIN";



    loginButton.onclick = () => {

        if (isOwner()) {

            logoutOwner();

        } else {

            showLoginModal();

        }

    };



    document.getElementById("addCarBtn").style.display =

        isOwner() ? "" : "none";

}





// ---------------- LOGIN MODAL ----------------



function showLoginModal() {



    let modal = document.getElementById("ownerLoginModal");



    if (!modal) {



        modal = document.createElement("div");



        modal.id = "ownerLoginModal";



        modal.innerHTML = `

            <div class="owner-login-box">



                <button type="button" id="ownerLoginClose"

                    class="owner-login-close">&times;</button>



                <h2>CARDEX OWNER LOGIN</h2>



                <p>Sign in to manage your vehicle collection.</p>



                <form id="ownerLoginForm">



                    <label for="ownerEmail">Email address</label>

                    <input type="email" id="ownerEmail"

                        placeholder="Your Supabase email" required>



                    <label for="ownerPassword">Password</label>

                    <input type="password" id="ownerPassword"

                        placeholder="Your password" required>



                    <button type="submit" id="ownerLoginSubmit">

                        SIGN IN

                    </button>



                    <p id="ownerLoginMessage"></p>



                </form>



            </div>

        `;



        document.body.appendChild(modal);



        const style = document.createElement("style");



        style.textContent = `

            #ownerLoginModal {

                position: fixed;

                inset: 0;

                z-index: 10000;

                display: flex;

                align-items: center;

                justify-content: center;

                padding: 20px;

                background: rgba(0,0,0,.85);

            }



            .owner-login-box {

                position: relative;

                width: 100%;

                max-width: 420px;

                padding: 30px;

                background: #111923;

                border: 1px solid #75d9e8;

                border-radius: 12px;

                color: white;

            }



            .owner-login-box h2 {

                color: #75d9e8;

                font-size: 19px;

                margin-bottom: 10px;

            }



            .owner-login-box p {

                color: #aab8c6;

                font-size: 13px;

                margin-bottom: 20px;

            }



            .owner-login-box label {

                display: block;

                margin: 15px 0 7px;

                font-size: 12px;

                color: #c5d0db;

            }



            .owner-login-box input {

                width: 100%;

                padding: 12px;

                background: #192532;

                border: 1px solid #344656;

                border-radius: 6px;

                color: white;

                box-sizing: border-box;

            }



            .owner-login-box button[type="submit"] {

                width: 100%;

                margin-top: 22px;

                padding: 13px;

                background: #75d9e8;

                border: none;

                border-radius: 6px;

                color: #111923;

                font-weight: 800;

                cursor: pointer;

            }



            .owner-login-close {

                position: absolute;

                right: 15px;

                top: 10px;

                border: 0;

                background: none;

                color: white;

                font-size: 28px;

                cursor: pointer;

            }



            #ownerLoginMessage {

                margin-top: 15px;

                overflow-wrap: anywhere;

            }



            .cloud-owner-actions {

                display: flex;

                flex-wrap: wrap;

                gap: 10px;

                margin: 15px 0;

            }



            .cloud-owner-actions button {

                padding: 10px 14px;

                border: 1px solid #75d9e8;

                border-radius: 6px;

                background: #192532;

                color: #75d9e8;

                cursor: pointer;

                font-weight: 700;

            }

        `;



        document.head.appendChild(style);



        document.getElementById("ownerLoginClose").onclick = () => {

            modal.style.display = "none";

        };



        document.getElementById("ownerLoginForm").onsubmit =

            loginOwner;

    }



    modal.style.display = "flex";

}





// ---------------- OWNER LOGIN ----------------



async function loginOwner(event) {



    event.preventDefault();



    const email = document.getElementById("ownerEmail").value.trim();

    const password = document.getElementById("ownerPassword").value;



    const message = document.getElementById("ownerLoginMessage");

    const submitButton = document.getElementById("ownerLoginSubmit");



    submitButton.disabled = true;

    message.textContent = "Signing in...";



    try {



        const { data, error } = await supabaseClient.auth.signInWithPassword({

            email,

            password

        });



        if (error) throw error;



        if (data.user.id !== OWNER_USER_ID) {



            await supabaseClient.auth.signOut();



            throw new Error("This account is not authorized to manage Cardex.");

        }



        currentUser = data.user;



        document.getElementById("ownerLoginModal").style.display = "none";



        createOwnerControls();



        await loadCloudCars();



        showMigrationControls();



        alert("Owner login successful!");



    } catch (error) {



        console.error(error);

        message.textContent = error.message;



    } finally {



        submitButton.disabled = false;

    }

}





// ---------------- OWNER LOGOUT ----------------



async function logoutOwner() {



    const confirmed = confirm("Log out of GTA 6 Cardex owner account?");



    if (!confirmed) return;



    const { error } = await supabaseClient.auth.signOut();



    if (error) {

        alert(error.message);

        return;

    }



    currentUser = null;



    createOwnerControls();



    await loadCloudCars();



    showCarDetailsPlaceholder();



}





// ---------------- LOGIN SESSION ----------------



async function checkOwnerSession() {



    const { data, error } = await supabaseClient.auth.getSession();



    if (error) {

        console.error(error);

        return;

    }



    const user = data.session?.user || null;



    currentUser = user && user.id === OWNER_USER_ID

        ? user

        : null;



    if (user && !currentUser) {

        await supabaseClient.auth.signOut();

    }



    createOwnerControls();

}





// ---------------- MIGRATION CONTROLS ----------------



function showMigrationControls() {



    let panel = document.getElementById("cloudOwnerPanel");



    if (!isOwner()) {

        if (panel) panel.remove();

        return;

    }



    if (!panel) {



        panel = document.createElement("div");



        panel.id = "cloudOwnerPanel";

        panel.className = "cloud-owner-actions";



        document.querySelector(".stats-dashboard").after(panel);

    }



    const migrated = localStorage.getItem(MIGRATION_KEY) === "complete";



    panel.innerHTML = migrated

        ? `<span style="color:#75d9e8">CLOUD MIGRATION VERIFIED</span>`

        : `

            <button type="button" id="migrateCarsBtn">

                MIGRATE LOCAL COLLECTION TO CLOUD

            </button>

            <span style="color:#aab8c6;font-size:12px">

                First-time setup: upload your existing cars and pictures.

            </span>

        `;



    const migrateButton = document.getElementById("migrateCarsBtn");



    if (migrateButton) {

        migrateButton.onclick = migrateLocalCollection;

    }

}





// ---------------- IMAGE UPLOAD ----------------



async function uploadImage(imageValue, carId) {



    if (!imageValue) return null;



    // Already uploaded to Supabase.

    if (imageValue.startsWith(

        "https\://" + window.SUPABASE_URL.replace(/^https:\/\//, "")

    )) {

        return imageValue;

    }



    // Existing relative starter image.

    if (!imageValue.startsWith("data:")) {

        return imageValue;

    }



    const response = await fetch(imageValue);

    const blob = await response.blob();



    let extension = "jpg";



    if (blob.type.includes("png")) extension = "png";

    if (blob.type.includes("webp")) extension = "webp";

    if (blob.type.includes("gif")) extension = "gif";



    const filePath =

        `${OWNER_USER_ID}/${String(carId)}.${extension}`;



    const { error } = await supabaseClient.storage

        .from(STORAGE_BUCKET)

        .upload(filePath, blob, {

            upsert: true,

            contentType: blob.type || "image/jpeg"

        });



    if (error) throw error;



    const { data } = supabaseClient.storage

        .from(STORAGE_BUCKET)

        .getPublicUrl(filePath);



    return data.publicUrl;

}





// ---------------- SAVE ONE CAR TO CLOUD ----------------



async function saveCarToCloud(car) {



    if (!isOwner()) {

        throw new Error("Owner login required.");

    }



    const imageUrl = await uploadImage(car.image, car.id);



    const record = {

        id: String(car.id),

        user_id: OWNER_USER_ID,

        name: car.name,

        category: car.category,

        location: car.location || "",

        position: car.position,

        image_url: imageUrl,

        tracker_type: car.trackerType || "None"

    };



    const { error } = await supabaseClient

        .from("cars")

        .upsert(record, { onConflict: "id" });



    if (error) throw error;



    return imageUrl;

}





// ---------------- DELETE ONE CAR FROM CLOUD ----------------



async function deleteCarFromCloud(carId) {



    if (!isOwner()) {

        throw new Error("Owner login required.");

    }



    const { error } = await supabaseClient

        .from("cars")

        .delete()

        .eq("id", String(carId))

        .eq("user_id", OWNER_USER_ID);



    if (error) throw error;

}





// ---------------- BUILD LOCAL COLLECTION ----------------



async function buildLocalCollection() {



    const response = await fetch("data/cars.json");



    if (!response.ok) {

        throw new Error("Could not load cars.json for migration.");

    }



    const baseCars = await response.json();



    const savedCars = getSavedCars();

    const overrides = getOverrides();

    const deleted = getDeletedCars();



    const visibleBaseCars = baseCars

        .filter(car => !deleted.includes(String(car.id)))

        .map(car => ({

            ...car,

            ...(overrides[String(car.id)] || {}),

            _isBaseCar: true

        }));



    const visibleSavedCars = savedCars

        .filter(car => !deleted.includes(String(car.id)))

        .map(car => ({

            ...car,

            ...(overrides[String(car.id)] || {}),

            _isBaseCar: false

        }));



    return [

        ...visibleBaseCars,

        ...visibleSavedCars

    ];

}





// ---------------- FIRST-TIME CLOUD MIGRATION ----------------



async function migrateLocalCollection() {



    if (!isOwner()) {

        alert("Please sign in as the Cardex owner.");

        return;

    }



    if (localStorage.getItem(MIGRATION_KEY) === "complete") {

        alert("Your collection has already been migrated.");

        return;

    }



    const confirmed = confirm(

        "Upload your 9 visible cars and their pictures to Supabase? Your local backup will remain unchanged."

    );



    if (!confirmed) return;



    const button = document.getElementById("migrateCarsBtn");



    if (button) {

        button.disabled = true;

        button.textContent = "UPLOADING...";

    }



    try {



        const localCars = await buildLocalCollection();



        // Do not overwrite an existing cloud collection.

        const { data: existingRows, error: checkError } =

            await supabaseClient

                .from("cars")

                .select("id")

                .limit(1);



        if (checkError) throw checkError;



        if (existingRows && existingRows.length > 0) {

            throw new Error(

                "Cloud table is not empty. Migration stopped to prevent duplicates or overwriting."

            );

        }



        let uploaded = 0;



        for (const car of localCars) {



            await saveCarToCloud(car);



            uploaded++;



            if (button) {

                button.textContent =

                    `UPLOADING ${uploaded}/${localCars.length}`;

            }

        }



        // Verify uploaded row count.

        const { data: verification, error: verifyError } =

            await supabaseClient

                .from("cars")

                .select("id");



        if (verifyError) throw verifyError;



        if (verification.length !== localCars.length) {

            throw new Error(

                `Verification failed. Expected ${localCars.length} cars but found ${verification.length}.`

            );

        }



        // Mark migration complete only after verification.

        localStorage.setItem(MIGRATION_KEY, "complete");



        await loadCloudCars();



        showMigrationControls();



        alert(

            `Migration successful! ${uploaded} cars are now stored in Supabase. Your local backup remains unchanged.`

        );



    } catch (error) {



        console.error("Migration error:", error);



        alert(

            "Migration was not marked complete. Error: " + error.message +

            "\n\nYour local browser backup has not been cleared. Check Supabase before trying again."

        );



        if (button) {

            button.disabled = false;

            button.textContent = "RETRY MIGRATION";

        }

    }

}





// ---------------- LOAD CLOUD CARS ----------------



async function loadCloudCars() {



    try {



        const { data, error } = await supabaseClient

            .from("cars")

            .select("*")

            .order("created_at", { ascending: true });



        if (error) throw error;



        allCars = (data || []).map(row => ({

            id: row.id,

            name: row.name,

            category: row.category,

            location: row.location,

            position: row.position,

            image: row.image_url || "",

            trackerType: row.tracker_type || "None",

            _isBaseCar: false

        }));



        cloudReady = true;



        showCars(allCars);

        updateCarStatistics();



    } catch (error) {



        cloudReady = false;



        console.error("Could not load cloud cars:", error);



        alert(

            "Could not load vehicles from Supabase. Check your internet connection and Supabase settings."

        );

    }

}





// ---------------- CAR DETAILS PLACEHOLDER ----------------



function showCarDetailsPlaceholder() {



    document.getElementById("carPanel").innerHTML = `

        <div class="empty-state">

            <div class="car-icon">🚘</div>

            <h2>WELCOME TO LEONIDA</h2>

            <p>Select a car marker on the map to view its location and details.</p>

        </div>

    `;

}







// ---------------- CATEGORY BEHAVIOUR ----------------

const NON_TRACKER_CATEGORIES = [
    "Secret Locations",
    "Collectable Cards",
    "Rare Guns",
    "Bikes"
];

function isNonTrackerCategory(category) {
    return NON_TRACKER_CATEGORIES.includes(category);
}

function getCategorySingular(category) {
    const names = {
        "Secret Locations": "Secret Location",
        "Collectable Cards": "Collectable Card",
        "Rare Guns": "Rare Gun",
        "Bikes": "Bike"
    };
    return names[category] || "Car";
}

function updateTrackerFieldVisibility() {
    const categorySelect = document.getElementById("newCarCategory");
    const trackerSelect = document.getElementById("newCarTracker");
    if (!categorySelect || !trackerSelect) return;

    const label = document.querySelector('label[for="newCarTracker"]');
    const wrapper =
        trackerSelect.closest(".form-group, .form-row, .form-field, .input-group") ||
        label?.closest(".form-group, .form-row, .form-field, .input-group") ||
        trackerSelect.parentElement;

    if (wrapper) {
        wrapper.style.display = isNonTrackerCategory(categorySelect.value) ? "none" : "";
    }

    if (isNonTrackerCategory(categorySelect.value)) {
        trackerSelect.value = "None";
    }
}


// ---------------- CAR DETAILS ----------------



function showCarDetails(car) {



    const trackerLabel = car.trackerType || "None";
    const specialCategory = isNonTrackerCategory(car.category);
    const categorySingular = getCategorySingular(car.category);


    const trackerColor =

        trackerLabel === "Yellow" ? "#F5C542" :

        trackerLabel === "Red" ? "#D94343" :

        "#9DAABD";



    const actions = isOwner()

        ? `

            <div class="car-detail-actions">

                <button type="button" id="editCarBtn" class="car-action-edit">

                    EDIT ${escapeHTML(categorySingular.toUpperCase())}

                </button>

                <button type="button" id="deleteCarBtn" class="car-action-delete">

                    DELETE ${escapeHTML(categorySingular.toUpperCase())}

                </button>

            </div>

        `

        : "";



    document.getElementById("carPanel").innerHTML = `



        <div class="car-detail-card">



            <div class="car-detail-image">

                <img

                    src="${escapeHTML(car.image || "")}"

                    alt="${escapeHTML(car.name)}"

                    onerror="this.style.display='none'"

                >

            </div>



            <div class="car-detail-content">



                <div class="car-detail-heading">

                    <span class="car-detail-label">${escapeHTML(specialCategory ? categorySingular.toUpperCase() + " DISCOVERED" : "VEHICLE DISCOVERED")}</span>

                    <span class="car-detail-id">#${escapeHTML(car.id)}</span>

                </div>



                <h2>${escapeHTML(car.name)}</h2>



                <div class="car-detail-category">

                    ${escapeHTML(car.category)}

                </div>



                <div class="car-detail-divider"></div>



                <div class="car-detail-info">



                    <div class="car-detail-row">

                        <span class="detail-label">LOCATION</span>

                        <span class="detail-value">

                            ${escapeHTML(car.location || "Not specified")}

                        </span>

                    </div>



                    ${specialCategory ? "" : `
                    <div class="car-detail-row">
                        <span class="detail-label">TRACKER</span>
                        <span class="tracker-status">
                            <span class="tracker-dot" style="background:${trackerColor}"></span>
                            ${escapeHTML(trackerLabel)}
                        </span>
                    </div>
                    `}



                </div>



                ${actions}



                <div class="car-detail-footer">

                    GTA 6 CARDEX

                    <span>${escapeHTML(specialCategory ? categorySingular.toUpperCase() + " DATABASE" : "VEHICLE DATABASE")}</span>

                </div>



            </div>

        </div>

    `;



    if (isOwner()) {



        document.getElementById("editCarBtn")

            .addEventListener("click", () => openEditCar(car));



        document.getElementById("deleteCarBtn")

            .addEventListener("click", () => deleteCar(car));

    }

}





// ---------------- CATEGORY MARKER ICONS ----------------

function getCategoryMarkerSVG(category) {
    const icons = {
        "Secret Locations": {
            color: "#F5C542",
            svg: `<circle cx="24" cy="24" r="18" fill="none" stroke="#F5C542" stroke-width="2.5"/>
                  <circle cx="24" cy="24" r="11" fill="none" stroke="#F5C542" stroke-width="2" opacity=".8"/>
                  <circle cx="24" cy="24" r="4" fill="#F5C542"/>
                  <path d="M24 4V13 M24 35V44 M4 24H13 M35 24H44" stroke="#F5C542" stroke-width="2.5" stroke-linecap="round"/>
                  <path d="M24 24L37 11" stroke="#FFF1A8" stroke-width="2.5" stroke-linecap="round"/>`
        },
        "Collectable Cards": {
            color: "#F0C66A",
            svg: `<rect x="10" y="5" width="28" height="38" rx="4" fill="#172638" stroke="#F0C66A" stroke-width="2.5"/>
                  <rect x="14" y="9" width="20" height="30" rx="2" fill="#263D55" stroke="#F0C66A" stroke-width="1.2"/>
                  <path d="M17 31L24 17L31 31Z" fill="#F0C66A" opacity=".95"/>
                  <circle cx="24" cy="25" r="3" fill="#172638"/>
                  <path d="M18 13H30" stroke="#FFF1A8" stroke-width="1.5" stroke-linecap="round"/>`
        },
        "Rare Guns": {
            color: "#EF4B55",
            svg: `<circle cx="24" cy="24" r="20" fill="#351A24" stroke="#EF4B55" stroke-width="2.5"/>
                  <path d="M10 17H34L39 20H44V24H33L29 22H21L19 27H16L17 22H10Z" fill="#F5F0F0" stroke="#EF4B55" stroke-width="1" stroke-linejoin="round"/>
                  <path d="M23 22L26 22L25 32H21Z" fill="#F5F0F0"/>
                  <path d="M12 14H30" stroke="#FF9AA0" stroke-width="1.5" stroke-linecap="round"/>`
        },
        "Bikes": {
            color: "#39D9E8",
            svg: `<circle cx="12" cy="33" r="7" fill="none" stroke="#39D9E8" stroke-width="2.5"/>
                  <circle cx="37" cy="33" r="7" fill="none" stroke="#39D9E8" stroke-width="2.5"/>
                  <path d="M12 33L20 20L29 33H12L24 33L31 19L37 33M18 20H25M29 16H34" fill="none" stroke="#E8FDFF" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
                  <path d="M24 17L28 17" stroke="#39D9E8" stroke-width="2.5" stroke-linecap="round"/>`
        }
    };

    const item = icons[category];
    if (!item) return null;

    return {
        color: item.color,
        html: `<div class="cardex-category-marker" style="--category-color:${item.color}">
            <svg viewBox="0 0 48 48" width="38" height="38" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${item.svg}</svg>
        </div>`
    };
}


// ---------------- MAP MARKERS ----------------



function showCars(cars) {



    carMarkers.forEach(marker => map.removeLayer(marker));



    carMarkers = [];



    cars.forEach(car => {



        const markerColor =

            car.trackerType === "Yellow" ? "#F5C542" :

            car.trackerType === "Red" ? "#D94343" :

            "#9DAABD";



                const categoryMarker = getCategoryMarkerSVG(car.category);

        const markerIcon = L.divIcon({
            className: "",
            html: categoryMarker
                ? categoryMarker.html
                : `<div class="car-map-marker" style="--marker-color:${markerColor}"><span></span></div>`,
            iconSize: categoryMarker ? [42, 42] : [30, 38],
            iconAnchor: categoryMarker ? [21, 21] : [15, 38]
        });



        const marker = L.marker(

            getMapPosition(car.position),

            { icon: markerIcon }

        ).addTo(map);



        marker.bindTooltip(escapeHTML(car.name));



        marker.on("click", () => showCarDetails(car));



        carMarkers.push(marker);

    });



    document.getElementById("carCount").textContent = cars.length;

}





// ---------------- SEARCH AND FILTER ----------------



function applyFilters() {



    const searchText = document.getElementById("searchInput")

        .value.toLowerCase().trim();



    const selectedCategory =

        document.getElementById("categoryFilter").value;



    const filteredCars = allCars.filter(car => {



        const matchesName = car.name

            .toLowerCase()

            .includes(searchText);



        const matchesCategory =

            selectedCategory === "All" ||

            car.category === selectedCategory;



        return matchesName && matchesCategory;

    });



    showCars(filteredCars);



    if (filteredCars.length === 0) {



        document.getElementById("carPanel").innerHTML = `

            <div class="empty-state">

                <h2>NO CARS FOUND</h2>

                <p>Try another name or category.</p>

            </div>

        `;

    }

}





// ---------------- STATISTICS ----------------



function updateCarStatistics() {



    const count = category =>

        allCars.filter(car => car.category === category).length;



    const trackerCount = type =>

        allCars.filter(car =>

            (car.trackerType || "None") === type

        ).length;



    document.getElementById("totalCars").textContent = allCars.length;



    document.getElementById("sportsCount").textContent = count("Sports Cars");

    document.getElementById("supercarsCount").textContent = count("Supercars");

    document.getElementById("suvCount").textContent = count("SUVs");

    document.getElementById("muscleCount").textContent = count("Muscle Cars");

    document.getElementById("otherCount").textContent = count("Other Vehicles");

    document.getElementById("secretLocationsCount").textContent = count("Secret Locations");
    document.getElementById("collectableCardsCount").textContent = count("Collectable Cards");
    document.getElementById("rareGunsCount").textContent = count("Rare Guns");
    document.getElementById("bikesCount").textContent = count("Bikes");



    document.getElementById("yellowCount").textContent = trackerCount("Yellow");

    document.getElementById("redCount").textContent = trackerCount("Red");

    document.getElementById("noneCount").textContent = trackerCount("None");

}





function refreshCars() {

    updateCarStatistics();

    applyFilters();

}





// ---------------- MODAL ELEMENTS ----------------



const addCarModal = document.getElementById("addCarModal");

const addCarBtn = document.getElementById("addCarBtn");

const closeModalBtn = document.getElementById("closeModalBtn");

const pickLocationBtn = document.getElementById("pickLocationBtn");

const locationStatus = document.getElementById("locationStatus");

const newCarX = document.getElementById("newCarX");

const newCarY = document.getElementById("newCarY");

const addCarForm = document.getElementById("addCarForm");





// ---------------- RESET EDITOR ----------------



function resetEditor() {



    editingCarId = null;

    editingCarIsBase = false;

    pickingLocation = false;



    addCarForm.reset();
    updateTrackerFieldVisibility();


    locationStatus.textContent = "No map location selected yet.";



    document.getElementById("map").style.cursor = "";



    const submitButton = addCarForm.querySelector('[type="submit"]');



    if (submitButton) submitButton.textContent = "SAVE CAR";



    const modalTitle = addCarModal.querySelector(".modal-header h2");



    if (modalTitle) modalTitle.textContent = "Add New Car";

}





// ---------------- ADD CAR MODAL ----------------



addCarBtn.addEventListener("click", () => {



    if (!isOwner()) {

        alert("Owner login required.");

        return;

    }



    resetEditor();

    addCarModal.classList.add("show");

});





closeModalBtn.addEventListener("click", () => {



    addCarModal.classList.remove("show");

    resetEditor();

});





addCarModal.addEventListener("click", event => {



    if (event.target === addCarModal) {

        addCarModal.classList.remove("show");

        resetEditor();

    }

});





// ---------------- EDIT CAR ----------------



function openEditCar(car) {



    if (!isOwner()) return;



    editingCarId = car.id;

    editingCarIsBase = false;



    document.getElementById("newCarName").value = car.name || "";

    document.getElementById("newCarCategory").value = car.category || "";

    document.getElementById("newCarLocation").value = car.location || "";

    document.getElementById("newCarTracker").value = car.trackerType || "None";
    updateTrackerFieldVisibility();


    newCarY.value = car.position[0];

    newCarX.value = car.position[1];



    document.getElementById("newCarImage").value = "";



    locationStatus.textContent =

        "Keep the existing picture or select a replacement.";



    addCarForm.querySelector('[type="submit"]').textContent = "SAVE CHANGES";



    addCarModal.querySelector(".modal-header h2").textContent = "Edit Car";



    addCarModal.classList.add("show");

}





// ---------------- PICK MAP LOCATION ----------------



pickLocationBtn.addEventListener("click", () => {



    if (!isOwner()) return;



    pickingLocation = true;



    addCarModal.classList.remove("show");



    locationStatus.textContent =

        "Click the map to select the car location.";



    document.getElementById("map").style.cursor = "crosshair";

});





function enableMapLocationPicker() {



    map.on("click", event => {



        if (!pickingLocation || !isOwner()) return;



        const x = Math.round(

            (event.latlng.lng / mapImageWidth) * 1000

        );



        const y = Math.round(

            (event.latlng.lat / mapImageHeight) * 1000

        );



        newCarX.value = Math.max(0, Math.min(1000, x));

        newCarY.value = Math.max(0, Math.min(1000, y));



        locationStatus.textContent =

            `Location selected: X = ${newCarX.value}, Y = ${newCarY.value}`;



        pickingLocation = false;



        document.getElementById("map").style.cursor = "";



        addCarModal.classList.add("show");

    });

}





// ---------------- ADD / UPDATE CAR ----------------



addCarForm.addEventListener("submit", async event => {



    event.preventDefault();



    if (!isOwner()) {

        alert("Please sign in as the Cardex owner.");

        return;

    }



    const submitButton = addCarForm.querySelector('[type="submit"]');



    submitButton.disabled = true;

    submitButton.textContent = "SAVING TO CLOUD...";



    try {



        const name = document.getElementById("newCarName").value.trim();

        const category = document.getElementById("newCarCategory").value;

        const imageFile = document.getElementById("newCarImage").files[0];

        const location = document.getElementById("newCarLocation").value.trim();

        const x = Number(newCarX.value);

        const y = Number(newCarY.value);

        const trackerType = isNonTrackerCategory(category)
            ? "None"
            : document.getElementById("newCarTracker").value;



        if (!name || !category || !location ||

            newCarX.value === "" || newCarY.value === "") {



            throw new Error(

                "Complete the car details and select a map location."

            );

        }



        if (!editingCarId && !imageFile) {

            throw new Error("Please select a car picture.");

        }



        if (imageFile && imageFile.size > 1.5 * 1024 * 1024) {

            throw new Error("Please choose an image smaller than 1.5 MB.");

        }



        const existingCar = editingCarId

            ? allCars.find(car => String(car.id) === String(editingCarId))

            : null;



        if (editingCarId && !existingCar) {

            throw new Error("Could not find this car. Refresh the page.");

        }



        const carData = {

            id: editingCarId || Date.now(),

            name,

            category,

            location,

            position: [y, x],

            image: existingCar?.image || "",

            trackerType

        };



        if (imageFile) {



            carData.image = await new Promise((resolve, reject) => {



                const reader = new FileReader();



                reader.onload = () => resolve(reader.result);

                reader.onerror = () => reject(

                    new Error("Could not read the selected image.")

                );



                reader.readAsDataURL(imageFile);

            });

        }



        // Save to cloud first.

        const cloudImageUrl = await saveCarToCloud(carData);



        carData.image = cloudImageUrl || "";



        // Update local backup after cloud save succeeds.

        if (editingCarId) {



            const localSavedCars = getSavedCars();

            const localIndex = localSavedCars.findIndex(car =>

                String(car.id) === String(editingCarId)

            );



            if (localIndex !== -1) {

                localSavedCars[localIndex] = carData;



                localStorage.setItem(

                    STORAGE_KEY,

                    JSON.stringify(localSavedCars)

                );

            }



        } else {



            const localSavedCars = getSavedCars();



            localSavedCars.push(carData);



            localStorage.setItem(

                STORAGE_KEY,

                JSON.stringify(localSavedCars)

            );

        }



        const existingIndex = allCars.findIndex(car =>

            String(car.id) === String(carData.id)

        );



        if (existingIndex >= 0) {

            allCars[existingIndex] = carData;

        } else {

            allCars.push(carData);

        }



        addCarModal.classList.remove("show");



        resetEditor();



        refreshCars();



        alert(

            editingCarId

                ? "Car updated successfully in the cloud!"

                : "Car added successfully to the cloud!"

        );



    } catch (error) {



        console.error(error);

        alert("Could not save car: " + error.message);



    } finally {



        submitButton.disabled = false;

        submitButton.textContent = editingCarId

            ? "SAVE CHANGES"

            : "SAVE CAR";

    }

});





// ---------------- DELETE CAR ----------------



async function deleteCar(car) {



    if (!isOwner()) return;



    const confirmed = confirm(

        `Are you sure you want to delete "${car.name}" from Cardex?`

    );



    if (!confirmed) return;



    try {



        await deleteCarFromCloud(car.id);



        // Keep local backup synchronized.

        const deleted = getDeletedCars();



        if (!deleted.includes(String(car.id))) {

            deleted.push(String(car.id));

        }



        localStorage.setItem(

            DELETED_KEY,

            JSON.stringify(deleted)

        );



        const savedCars = getSavedCars().filter(item =>

            String(item.id) !== String(car.id)

        );



        localStorage.setItem(

            STORAGE_KEY,

            JSON.stringify(savedCars)

        );



        const overrides = getOverrides();



        delete overrides[String(car.id)];



        localStorage.setItem(

            OVERRIDES_KEY,

            JSON.stringify(overrides)

        );



        allCars = allCars.filter(item =>

            String(item.id) !== String(car.id)

        );



        refreshCars();



        showCarDetailsPlaceholder();



        alert("Vehicle deleted from the cloud successfully.");



    } catch (error) {



        console.error(error);

        alert("Could not delete car: " + error.message);

    }

}





// ---------------- START WEBSITE ----------------



async function startWebsite() {



    try {



        // Load map dimensions first.

        const dimensions = await loadMapImage();



        mapImageWidth = dimensions.width;

        mapImageHeight = dimensions.height;



        // Initialize map.

        map = L.map("map", {

            crs: L.CRS.Simple,

            minZoom: -2,

            maxZoom: 2

        });



        const bounds = [

            [0, 0],

            [mapImageHeight, mapImageWidth]

        ];



        L.imageOverlay(MAP_IMAGE, bounds).addTo(map);



        map.fitBounds(bounds);



        // Check owner session.

        await checkOwnerSession();



        // Load public cloud collection.

        await loadCloudCars();



        // Show migration option to owner if needed.

        showMigrationControls();



        // Search and filters.

        document.getElementById("searchInput")

            .addEventListener("input", applyFilters);



        document.getElementById("categoryFilter")

            .addEventListener("change", applyFilters);



        // Map location picker.

        enableMapLocationPicker();



        // Listen for future authentication changes.

        supabaseClient.auth.onAuthStateChange((event, session) => {



            if (event === "SIGNED_OUT") {



                currentUser = null;



                createOwnerControls();



                showMigrationControls();



                loadCloudCars();

            }

        });



    } catch (error) {



        console.error("Website startup error:", error);



        alert(

            "Could not start Cardex. Check the map image, Supabase configuration and browser console."

        );

    }

}





// ---------------- INITIALIZE ----------------



startWebsite();
