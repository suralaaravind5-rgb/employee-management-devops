
pipeline {
    agent any

    options {
        timestamps()
    }

    environment {
        JAVA_HOME = '/usr/lib/jvm/java-21-amazon-corretto.x86_64'
        PATH = "${JAVA_HOME}/bin:${PATH}"

        IMAGE_NAME = 'employee-management'

        AWS_REGION = 'ap-southeast-2'
        AWS_ACCOUNT_ID = '314832971986'

        ECR_REGISTRY = '314832971986.dkr.ecr.ap-southeast-2.amazonaws.com'
        ECR_REPOSITORY = 'employee-management'

        EKS_CLUSTER = 'employee-management-eks'
        K8S_NAMESPACE = 'default'
        K8S_DEPLOYMENT = 'employee-management'
        K8S_CONTAINER = 'employee-management'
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
                    sh '''
                        docker build \
                            -t ${ECR_REGISTRY}/${ECR_REPOSITORY}:${BUILD_NUMBER} .
                    '''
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
                            ${ECR_REGISTRY}/${ECR_REPOSITORY}:${BUILD_NUMBER}

                        echo "Trivy scan completed successfully!"
                    '''
                }
            }
        }

        stage('Push Image to Amazon ECR') {
            steps {
                sh '''
                    echo "Logging in to Amazon ECR..."

                    aws ecr get-login-password \
                        --region ${AWS_REGION} | \
                        docker login \
                        --username AWS \
                        --password-stdin ${ECR_REGISTRY}

                    echo "Pushing Docker image to ECR..."

                    docker push \
                        ${ECR_REGISTRY}/${ECR_REPOSITORY}:${BUILD_NUMBER}

                    echo "Image pushed successfully!"
                '''
            }
        }

        stage('Deploy to Amazon EKS') {
            steps {
                sh '''
                    echo "Updating kubeconfig..."

                    aws eks update-kubeconfig \
                        --region ${AWS_REGION} \
                        --name ${EKS_CLUSTER}

                    echo "Checking EKS connection..."

                    kubectl get nodes

                    echo "Deploying new application image..."

                    kubectl set image \
                        deployment/${K8S_DEPLOYMENT} \
                        ${K8S_CONTAINER}=${ECR_REGISTRY}/${ECR_REPOSITORY}:${BUILD_NUMBER} \
                        -n ${K8S_NAMESPACE}

                    echo "Waiting for Kubernetes rollout..."

                    kubectl rollout status \
                        deployment/${K8S_DEPLOYMENT} \
                        -n ${K8S_NAMESPACE} \
                        --timeout=300s

                    echo "EKS deployment completed successfully!"
                '''
            }
        }

        stage('Verify Kubernetes Deployment') {
            steps {
                sh '''
                    echo "========== DEPLOYMENT STATUS =========="

                    kubectl get deployment ${K8S_DEPLOYMENT} \
                        -n ${K8S_NAMESPACE}

                    echo "========== POD STATUS =========="

                    kubectl get pods \
                        -n ${K8S_NAMESPACE} \
                        -o wide

                    echo "========== SERVICE STATUS =========="

                    kubectl get service \
                        -n ${K8S_NAMESPACE}

                    echo "========== RUNNING IMAGE =========="

                    kubectl get deployment ${K8S_DEPLOYMENT} \
                        -n ${K8S_NAMESPACE} \
                        -o jsonpath="{.spec.template.spec.containers[0].image}"

                    echo ""
                '''
            }
        }
    }

    post {
        success {
            echo 'BUILD, SECURITY SCAN, ECR PUSH AND EKS DEPLOYMENT SUCCESSFUL!'
        }

        failure {
            echo 'PIPELINE FAILED! Check Jenkins console output.'
        }

        always {
            echo 'Pipeline execution completed.'
        }
    }
}





