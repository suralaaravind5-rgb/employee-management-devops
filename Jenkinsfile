

pipeline {
    agent any

    environment {
        JAVA_HOME = '/usr/lib/jvm/java-21-amazon-corretto.x86_64'
        PATH = "${JAVA_HOME}/bin:${PATH}"

        IMAGE_NAME = 'employee-management'

        AWS_REGION = 'ap-southeast-2'
        AWS_ACCOUNT_ID = '314832971986'
        ECR_REGISTRY = '314832971986.dkr.ecr.ap-southeast-2.amazonaws.com'
        ECR_REPOSITORY = 'employee-management'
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

        stage('Push to Amazon ECR') {
            steps {
                sh '''
                    echo "Authenticating with Amazon ECR..."

                    aws ecr get-login-password \
                        --region ${AWS_REGION} | \
                        docker login \
                        --username AWS \
                        --password-stdin ${ECR_REGISTRY}

                    echo "Tagging Docker image..."

                    docker tag \
                        ${IMAGE_NAME}:${BUILD_NUMBER} \
                        ${ECR_REGISTRY}/${ECR_REPOSITORY}:${BUILD_NUMBER}

                    echo "Pushing image to Amazon ECR..."

                    docker push \
                        ${ECR_REGISTRY}/${ECR_REPOSITORY}:${BUILD_NUMBER}

                    echo "ECR image push completed successfully!"
                    echo "Image: ${ECR_REGISTRY}/${ECR_REPOSITORY}:${BUILD_NUMBER}"
                '''
            }
        }

        stage('Deploy') {
            steps {
                sh '''
                    echo "Starting safe deployment..."

                    docker rm -f employee-management-new || true
                    docker rm -f employee-management-rollback || true

                    OLD_CONTAINER_EXISTS=false

                    if docker container inspect employee-management >/dev/null 2>&1; then
                        echo "Preserving existing application..."

                        docker rename employee-management employee-management-rollback
                        docker stop employee-management-rollback || true

                        OLD_CONTAINER_EXISTS=true
                    fi

                    echo "Starting new application..."

                    if ! docker run -d \
                        --name employee-management-new \
                        -p 8082:8081 \
                        ${IMAGE_NAME}:${BUILD_NUMBER}; then

                        echo "New container failed to start"

                        if [ "$OLD_CONTAINER_EXISTS" = true ]; then
                            docker rename employee-management-rollback employee-management
                            docker start employee-management
                        fi

                        exit 1
                    fi

                    echo "Checking application health..."

                    for i in $(seq 1 30); do
                        if curl -fsS http://localhost:8082/actuator/health; then

                            echo "New application is healthy!"

                            docker rename employee-management-new employee-management

                            if [ "$OLD_CONTAINER_EXISTS" = true ]; then
                                docker rm -f employee-management-rollback || true
                            fi

                            echo "Deployment completed successfully!"
                            exit 0
                        fi

                        echo "Waiting for application... attempt $i/30"
                        sleep 5
                    done

                    echo "New application failed health check"

                    docker logs employee-management-new || true
                    docker rm -f employee-management-new || true

                    if [ "$OLD_CONTAINER_EXISTS" = true ]; then
                        echo "Rolling back to previous application..."

                        docker rename employee-management-rollback employee-management
                        docker start employee-management
                    fi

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




