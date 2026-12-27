// Only for testing the alarm rules without Android: `task test:kotlin`.
// The app builds these files through ../build.gradle.
import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    kotlin("jvm") version "2.2.0"
}

repositories {
    mavenCentral()
}

// Read from the app's build file, where Dependabot updates it, so that the tests use the same version
val gsonVersion = Regex("""com\.google\.code\.gson:gson:([\w.-]+)""")
    .find(file("../build.gradle").readText())
    ?.groupValues?.get(1)
    ?: error("No Gson version found in ../build.gradle")

dependencies {
    implementation("com.google.code.gson:gson:$gsonVersion")
    testImplementation(kotlin("test"))
}

sourceSets {
    main { kotlin.setSrcDirs(listOf("../src/main/java/expo/modules/alarm/core")) }
    test { kotlin.setSrcDirs(listOf("src")) }
}

java {
    sourceCompatibility = JavaVersion.VERSION_17
    targetCompatibility = JavaVersion.VERSION_17
}

kotlin {
    compilerOptions { jvmTarget.set(JvmTarget.JVM_17) }
}

tasks.test {
    useJUnitPlatform()
    testLogging {
        events("failed")
        exceptionFormat = org.gradle.api.tasks.testing.logging.TestExceptionFormat.FULL
    }
}
