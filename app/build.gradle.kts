plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "gr.askisi.app"
    compileSdk = 34
    defaultConfig {
        applicationId = "gr.askisi.app"
        minSdk = 26
        targetSdk = 34
        versionCode = 2
        versionName = "1.1"
    }
    // Αν υπάρχει το τοπικό app/debug.keystore, η νέα έκδοση εγκαθίσταται πάνω στην παλιά. Δεν ανεβαίνει στο GitHub.
    file("debug.keystore").takeIf { it.exists() }?.let { key ->
        signingConfigs.getByName("debug") {
            storeFile = key
            storePassword = "android"
            keyAlias = "androiddebugkey"
            keyPassword = "android"
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
}

dependencies {
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.json:json:20240303")
}
