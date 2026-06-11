// Firebase Service Layer
// Handles all Firebase operations: Auth, Firestore, Storage

window.firebaseService = {
  initialized: false,
  currentUser: null,

  // Initialize Firebase
  async initializeFirebase() {
    try {
      // Initialize Firebase
      firebase.initializeApp(firebaseConfig);
      
      // Get Firebase services
      this.auth = firebase.auth();
      this.db = firebase.firestore();
      this.storage = firebase.storage();
      
      // Enable offline persistence for Firestore
      this.db.enablePersistence()
        .catch((err) => {
          if (err.code === "failed-precondition") {
            console.log("Multiple tabs open, persistence disabled");
          } else if (err.code === "unimplemented") {
            console.log("Browser doesn't support persistence");
          }
        });

      // Listen to auth state changes
      this.auth.onAuthStateChanged((user) => {
        this.currentUser = user;
        if (window.onAuthStateChanged) {
          window.onAuthStateChanged(user);
        }
      });

      this.initialized = true;
      console.log("Firebase initialized successfully");
      return { success: true };
    } catch (error) {
      console.error("Firebase initialization error:", error);
      return { success: false, error: error.message };
    }
  },

  // ============ AUTHENTICATION ============

  // Login with email and password
  async loginAdmin(email, password) {
    try {
      const result = await this.auth.signInWithEmailAndPassword(email, password);
      return { success: true, user: result.user };
    } catch (error) {
      console.error("Login error:", error);
      return { success: false, error: error.message };
    }
  },

  // Logout
  async logoutAdmin() {
    try {
      await this.auth.signOut();
      return { success: true };
    } catch (error) {
      console.error("Logout error:", error);
      return { success: false, error: error.message };
    }
  },

  // Check if admin is logged in
  isAdminLoggedIn() {
    return this.currentUser !== null;
  },

  // Get current user
  getCurrentUser() {
    return this.currentUser;
  },

  // ============ FIRESTORE QUERIES ============

  // Fetch all projects
  async fetchAllProjects() {
    try {
      const snapshot = await this.db.collection("projects").orderBy("createdAt", "desc").get();
      const projects = [];
      snapshot.forEach((doc) => {
        projects.push({
          id: doc.id,
          ...doc.data()
        });
      });
      return { success: true, data: projects };
    } catch (error) {
      console.error("Fetch projects error:", error);
      return { success: false, error: error.message, data: [] };
    }
  },

  // Fetch project by slug
  async fetchProjectBySlug(slug) {
    try {
      const snapshot = await this.db.collection("projects")
        .where("slug", "==", slug)
        .limit(1)
        .get();
      
      if (snapshot.empty) {
        return { success: false, error: "Project not found", data: null };
      }

      const doc = snapshot.docs[0];
      return {
        success: true,
        data: {
          id: doc.id,
          ...doc.data()
        }
      };
    } catch (error) {
      console.error("Fetch project error:", error);
      return { success: false, error: error.message, data: null };
    }
  },

  // Add new project
  async addProject(projectData) {
    try {
      if (!this.currentUser) {
        return { success: false, error: "Not authenticated" };
      }

      const now = new Date().toISOString();
      const docRef = await this.db.collection("projects").add({
        ...projectData,
        createdAt: now,
        updatedAt: now,
        createdBy: this.currentUser.uid
      });

      return { success: true, id: docRef.id };
    } catch (error) {
      console.error("Add project error:", error);
      return { success: false, error: error.message };
    }
  },

  // Update project
  async updateProject(projectId, updates) {
    try {
      if (!this.currentUser) {
        return { success: false, error: "Not authenticated" };
      }

      updates.updatedAt = new Date().toISOString();
      await this.db.collection("projects").doc(projectId).update(updates);
      return { success: true };
    } catch (error) {
      console.error("Update project error:", error);
      return { success: false, error: error.message };
    }
  },

  // Delete project
  async deleteProject(projectId) {
    try {
      if (!this.currentUser) {
        return { success: false, error: "Not authenticated" };
      }

      await this.db.collection("projects").doc(projectId).delete();
      return { success: true };
    } catch (error) {
      console.error("Delete project error:", error);
      return { success: false, error: error.message };
    }
  },

  // Add update to project
  async addProjectUpdate(projectId, updateData) {
    try {
      if (!this.currentUser) {
        return { success: false, error: "Not authenticated" };
      }

      const now = new Date().toISOString();
      await this.db.collection("projects").doc(projectId).update({
        updates: firebase.firestore.FieldValue.arrayUnion({
          ...updateData,
          date: now,
          id: `update_${Date.now()}`
        }),
        updatedAt: now
      });

      return { success: true };
    } catch (error) {
      console.error("Add update error:", error);
      return { success: false, error: error.message };
    }
  },

  // ============ STORAGE ============

  // Upload single image
  async uploadImage(file) {
    try {
      if (!this.currentUser) {
        return { success: false, error: "Not authenticated" };
      }

      // Validate file size (3MB max)
      if (file.size > 3 * 1024 * 1024) {
        return { success: false, error: "File size exceeds 3MB limit" };
      }

      const timestamp = Date.now();
      const filename = `${timestamp}_${file.name}`;
      const storagePath = `images/${filename}`;

      const snapshot = await this.storage.ref(storagePath).put(file);
      const url = await snapshot.ref.getDownloadURL();

      return { success: true, url: url, path: storagePath };
    } catch (error) {
      console.error("Upload image error:", error);
      return { success: false, error: error.message };
    }
  },

  // Upload multiple images
  async uploadMultipleImages(files) {
    try {
      if (!this.currentUser) {
        return { success: false, error: "Not authenticated" };
      }

      const urls = [];
      for (const file of files) {
        const result = await this.uploadImage(file);
        if (result.success) {
          urls.push(result.url);
        }
      }

      return { success: true, urls: urls };
    } catch (error) {
      console.error("Upload multiple images error:", error);
      return { success: false, error: error.message, urls: [] };
    }
  },

  // ============ REAL-TIME LISTENERS ============

  // Listen to all projects (real-time)
  listenToProjects(callback) {
    try {
      this.projectsListener = this.db.collection("projects")
        .orderBy("createdAt", "desc")
        .onSnapshot(
          (snapshot) => {
            const projects = [];
            snapshot.forEach((doc) => {
              projects.push({
                id: doc.id,
                ...doc.data()
              });
            });
            callback({ success: true, data: projects });
          },
          (error) => {
            console.error("Listener error:", error);
            callback({ success: false, error: error.message });
          }
        );

      return { success: true };
    } catch (error) {
      console.error("Setup listener error:", error);
      return { success: false, error: error.message };
    }
  },

  // Stop listening to projects
  stopListeningToProjects() {
    if (this.projectsListener) {
      this.projectsListener();
      this.projectsListener = null;
    }
  }
};

console.log("Firebase Service initialized");
