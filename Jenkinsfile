pipeline {
    agent any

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
                    sh './gradlew clean build'
                }
            }
        }

        stage('Test') {
            steps {
                echo 'Employee Management tests completed'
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