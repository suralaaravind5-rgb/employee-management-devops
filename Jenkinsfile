
pipeline {
    agent any

    environment {
        JAVA_HOME = '/usr/lib/jvm/java-21-amazon-corretto.x86_64'
        PATH = "${JAVA_HOME}/bin:${PATH}"
    }

    stages {
        stage('Checkout') {
            steps {
                echo 'GitHub source code retrieved successfully'
            }
        }

        stage('Build') {
            steps {
                dir('employee-management') {
                    sh 'chmod +x gradlew'
                    sh './gradlew build --no-daemon --max-workers=1'
                }
            }
        }

        stage('Test') {
            steps {
                echo 'Tests are executed as part of Gradle build'
            }
        }
    }

    post {
        success {
            echo 'BUILD SUCCESSFUL!'
        }
        failure {
            echo 'BUILD FAILED! Check console output.'
        }
    }
}
