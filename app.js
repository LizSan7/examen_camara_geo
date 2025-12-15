const openCameraBtn = document.getElementById('openCamera');
const switchCameraBtn = document.getElementById('switchCamera');
const takePhotoBtn = document.getElementById('takePhoto');

const cameraContainer = document.getElementById('cameraContainer');
const video = document.getElementById('video');
const canvas = document.getElementById('canvas');

const gallerySection = document.getElementById('gallerySection');
const photoGallery = document.getElementById('photoGallery');
const photoCount = document.getElementById('photoCount');
const message = document.getElementById('message');

const photoModal = document.getElementById('photoModal');
const modalImage = document.getElementById('modalImage');
const modalCoords = document.getElementById('modalCoords');
const modalMapLink = document.getElementById('modalMapLink');
const closeModal = document.getElementById('closeModal');

let stream = null;
let useFrontCamera = true;
let hasBackCamera = false;
let db = null;


const request = indexedDB.open('cameraPWA_DB', 1);

request.onupgradeneeded = e => {
  db = e.target.result;
  db.createObjectStore('photos', { keyPath: 'id' });
};

request.onsuccess = e => {
  db = e.target.result;
  loadPhotos();
};




openCameraBtn.addEventListener('click', async () => {
 try {
        const constraints = {
            video: {
                facingMode: { ideal: 'environment' },
                width: { ideal: 320 },
                height: { ideal: 240 }
            }
        };

        stream = await navigator.mediaDevices.getUserMedia(constraints);
        
        video.srcObject = stream;
        
        
        
        console.log('Cámara abierta exitosamente');
    } catch (error) {
        console.error('Error al acceder a la cámara:', error);
        alert('No se pudo acceder a la cámara. Asegúrate de dar permisos.');
    }

  cameraContainer.style.display = 'block';
  takePhotoBtn.style.display = 'inline-block';
});




takePhotoBtn.addEventListener('click', async () => {
  if (!stream) return;

  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;

  const ctx = canvas.getContext('2d');
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

  const blob = await new Promise(resolve =>
    canvas.toBlob(resolve, 'image/jpeg', 0.9)
  );

  try {
    const location = await getLocation();
    savePhoto(blob, location);
    showModal(blob, location);
    showMessage('', 'success');
  } catch {
    showMessage('No se pudo obtener la ubicación', 'error');
  }

    stream.getTracks().forEach(track => track.stop());
    cameraContainer.style.display = 'none';
    takePhotoBtn.style.display = 'none';
});


function getLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) reject();

    navigator.geolocation.getCurrentPosition(
      pos => {
        resolve({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          timestamp: Date.now()
        });
      },
      () => reject(),
      { enableHighAccuracy: true }
    );
  });
}


function savePhoto(blob, location) {
  const tx = db.transaction('photos', 'readwrite');
  const store = tx.objectStore('photos');

  store.add({
    id: Date.now(),
    image: blob,
    location
  });

  tx.oncomplete = loadPhotos;
}


function loadPhotos() {
  photoGallery.innerHTML = '';

  const tx = db.transaction('photos', 'readonly');
  const store = tx.objectStore('photos');

  let count = 0;

  store.openCursor().onsuccess = e => {
    const cursor = e.target.result;
    if (!cursor) {
      photoCount.textContent = count;
      gallerySection.style.display = count > 0 ? 'block' : 'none';
      return;
    }

    count++;

    const photoItem = document.createElement('div');
    photoItem.className = 'photo-item';

    const img = document.createElement('img');
    img.src = URL.createObjectURL(cursor.value.image);

    const p = document.createElement('p');
    p.textContent = `Lat: ${cursor.value.location.lat.toFixed(4)}, Lng: ${cursor.value.location.lng.toFixed(4)}`;

    photoItem.appendChild(img);
    photoItem.appendChild(p);

    photoItem.addEventListener('click', () => {
      const { lat, lng } = cursor.value.location;
      window.open(`https://www.google.com/maps?q=${lat},${lng}`);
    });

    photoGallery.appendChild(photoItem);
    cursor.continue();
  };
}


function showMessage(text, type) {
  message.textContent = text;
  message.className = `message show ${type}`;

  setTimeout(() => {
    message.className = 'message';
  }, 2500);
}


function showModal(blob, location) {
  modalImage.src = URL.createObjectURL(blob);
  modalCoords.textContent = `Latitud: ${location.lat.toFixed(6)}, Longitud: ${location.lng.toFixed(6)}`;
  modalMapLink.href = `https://www.google.com/maps?q=${location.lat},${location.lng}`;
  photoModal.classList.add('show');
}

closeModal.addEventListener('click', () => {
  photoModal.classList.remove('show');
});
