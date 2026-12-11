
pipeline {
    agent any

    environment {
        JAVA_HOME = '/usr/lib/jvm/java-21-amazon-corretto.x86_64'
        PATH = "${JAVA_HOME}/bin:${PATH}"
        IMAGE_NAME = 'employee-management'
    }

    stages {
        stage('Checkout') {
            steps {
                echo 'Source code is available in Jenkins workspace'
            }
        }

        stage('Build and Test') {
            steps {
                dir('employee-management') {
                    sh 'chmod +x gradlew'
                    sh './gradlew clean build --no-daemon --max-workers=1'
                }
            }
        }

        stage('SonarQube Analysis') {
            steps {
                dir('employee-management') {
                    withSonarQubeEnv('SonarQube') {
                        sh './gradlew sonar --no-daemon --max-workers=1'
                    }
                }
            }
        }

        stage('Quality Gate') {
            steps {
                timeout(time: 5, unit: 'MINUTES') {
                    waitForQualityGate abortPipeline: true
                }
            }
        }

        stage('Docker Build') {
            steps {
                dir('employee-management') {
                    sh 'docker build -t ${IMAGE_NAME}:${BUILD_NUMBER} .'
                }
            }
        }

        stage('Trivy Image Scan') {
            steps {
                withEnv(['TMPDIR=/var/cache/trivy-tmp']) {
                    sh '''
                        echo "Starting Trivy vulnerability scan..."

                        mkdir -p "$TMPDIR"

                        if [ ! -w "$TMPDIR" ]; then
                            echo "ERROR: Trivy temporary directory is not writable"
                            exit 1
                        fi

                        echo "Temporary directory: $TMPDIR"
                        df -h "$TMPDIR"

                        trivy image \
                            --scanners vuln \
                            --severity HIGH,CRITICAL \
                            --exit-code 1 \
                            ${IMAGE_NAME}:${BUILD_NUMBER}

                        echo "Trivy scan completed successfully!"
                    '''
                }
            }
        }

        stage('Deploy') {
            steps {
                sh '''
                    docker rm -f employee-management-new || true

                    docker run -d \
                        --name employee-management-new \
                        -p 8082:8081 \
                        employee-management:${BUILD_NUMBER}

                    for i in $(seq 1 30); do
                        if curl -fsS http://localhost:8082/actuator/health; then
                            echo "New application is healthy"

                            docker rm -f employee-management || true

                            docker rename employee-management-new employee-management

                            exit 0
                        fi

                        sleep 5
                    done

                    echo "New application failed health check"
                    docker logs employee-management-new
                    docker rm -f employee-management-new
                    exit 1
                '''
            }
        }
    }

    post {
        success {
            echo 'BUILD AND DEPLOYMENT SUCCESSFUL!'
        }

        failure {
            echo 'PIPELINE FAILED! Check console output.'
        }

        always {
            echo 'Pipeline execution completed.'
        }
    }
}


