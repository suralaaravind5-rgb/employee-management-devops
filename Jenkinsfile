
pipeline {
    agent any

    options {
        timestamps()
        disableConcurrentBuilds()
    }

    environment {
        JAVA_HOME = '/usr/lib/jvm/java-21-amazon-corretto.x86_64'
        PATH = "${JAVA_HOME}/bin:${PATH}"

        AWS_REGION = 'ap-southeast-2'
        AWS_ACCOUNT_ID = '314832971986'

        ECR_REGISTRY = '314832971986.dkr.ecr.ap-southeast-2.amazonaws.com'
        ECR_REPOSITORY = 'department-service'

        EKS_CLUSTER = 'employee-management-eks'
        K8S_NAMESPACE = 'default'
        K8S_DEPLOYMENT = 'department-service'
        K8S_CONTAINER = 'department-service'
    }

    stages {

        stage('Checkout') {
            steps {
                echo 'Department Service source code checked out.'
                sh 'git rev-parse HEAD'
            }
        }

        stage('Build and Test') {
            steps {
                dir('department-service') {
                    sh 'chmod +x gradlew'

                    sh '''
                        ./gradlew clean build \
                            --no-daemon \
                            --max-workers=1
                    '''
                }
            }
        }

        stage('SonarQube Analysis') {
            steps {
                dir('department-service') {
                    withSonarQubeEnv('SonarQube') {
                        sh '''
                            ./gradlew sonar \
                                --no-daemon \
                                --max-workers=1
                        '''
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
                dir('department-service') {
                    sh '''
                        docker build \
                            -t ${ECR_REGISTRY}/${ECR_REPOSITORY}:build-${BUILD_NUMBER} .
                    '''
                }
            }
        }

        stage('Trivy Image Scan') {
            steps {
                withEnv(['TMPDIR=/var/cache/trivy-tmp']) {
                    sh '''
                        set -eu

                        echo "Starting Trivy vulnerability scan..."

                        mkdir -p "$TMPDIR"
                        df -h "$TMPDIR"

                        trivy image \
                            --scanners vuln \
                            --severity HIGH,CRITICAL \
                            --exit-code 1 \
                            ${ECR_REGISTRY}/${ECR_REPOSITORY}:build-${BUILD_NUMBER}

                        echo "Trivy scan completed successfully!"
                    '''
                }
            }
        }

        stage('Push Image to Amazon ECR') {
            steps {
                sh '''
                    set -eu

                    echo "Logging in to Amazon ECR..."

                    aws ecr get-login-password \
                        --region ${AWS_REGION} | \
                        docker login \
                        --username AWS \
                        --password-stdin ${ECR_REGISTRY}

                    echo "Pushing Department Service image..."

                    docker push \
                        ${ECR_REGISTRY}/${ECR_REPOSITORY}:build-${BUILD_NUMBER}

                    echo "ECR push successful!"
                '''
            }
        }

        stage('Update GitOps Manifest') {
            steps {
                withCredentials([
                    string(
                        credentialsId: 'YOUR_EXISTING_GITHUB_CREDENTIAL_ID',
                        variable: 'GITHUB_TOKEN'
                    )
                ]) {
                    sh '''
                        set -eu
                        set +x

                        echo "========== GITOPS UPDATE =========="

                        cd "$WORKSPACE"

                        # Prevent executable-bit changes from gradlew
                        git config core.filemode false

                        git config user.name "jenkins"
                        git config user.email "jenkins@users.noreply.github.com"

                        # Fetch latest GitHub main branch
                        git fetch origin main

                        git checkout -B main origin/main

                        # Define new Docker image
                        IMAGE_URI="${ECR_REGISTRY}/${ECR_REPOSITORY}:build-${BUILD_NUMBER}"

                        MANIFEST="k8s/department-deployment.yaml"

                        # Verify manifest exists
                        test -f "$MANIFEST"

                        # Verify existing Department Service image entry
                        if ! grep -Eq '^[[:space:]]*image:[[:space:]]*.*department-service:' "$MANIFEST"; then
                            echo "ERROR: Department Service image entry not found!"
                            exit 1
                        fi

                        # Update Kubernetes deployment manifest
                        sed -E -i \
                            "s|^([[:space:]]*image:[[:space:]]*).*department-service:.*|\\1${IMAGE_URI}|" \
                            "$MANIFEST"

                        # Verify updated image
                        grep -F "$IMAGE_URI" "$MANIFEST"

                        # Stage GitOps manifest
                        git add "$MANIFEST"

                        if ! git diff --cached --quiet; then

                            git commit -m "Deploy department-service build-${BUILD_NUMBER}"

                            # Authenticate using HTTP authorization header
                            AUTH_HEADER=$(printf 'x-access-token:%s' "$GITHUB_TOKEN" | base64 | tr -d '\\n')

                            # Push directly to GitHub main
                            git -c http.extraheader="AUTHORIZATION: basic ${AUTH_HEADER}" \
                                push origin HEAD:main

                            unset AUTH_HEADER

                            echo "GitOps manifest pushed successfully!"

                        else
                            echo "Manifest already contains the requested image."
                        fi

                        echo "========== GITOPS UPDATE COMPLETED =========="
                    '''
                }
            }
        }

        stage('Verify ArgoCD Deployment') {
            steps {
                sh '''
                    set -eu

                    echo "========== UPDATE EKS KUBECONFIG =========="

                    aws eks update-kubeconfig \
                        --region ${AWS_REGION} \
                        --name ${EKS_CLUSTER}

                    echo "========== VERIFY EKS CONNECTION =========="

                    kubectl cluster-info

                    echo "========== WAIT FOR ARGOCD DEPLOYMENT =========="

                    kubectl rollout status \
                        deployment/${K8S_DEPLOYMENT} \
                        -n ${K8S_NAMESPACE} \
                        --timeout=300s

                    echo "========== DEPLOYMENT STATUS =========="

                    kubectl get deployment ${K8S_DEPLOYMENT} \
                        -n ${K8S_NAMESPACE}

                    echo "========== POD STATUS =========="

                    kubectl get pods \
                        -n ${K8S_NAMESPACE} \
                        -o wide

                    echo "========== SERVICE STATUS =========="

                    kubectl get services \
                        -n ${K8S_NAMESPACE}

                    echo "========== RUNNING IMAGE =========="

                    ACTUAL_IMAGE=$(kubectl get deployment ${K8S_DEPLOYMENT} \
                        -n ${K8S_NAMESPACE} \
                        -o jsonpath='{.spec.template.spec.containers[?(@.name=="department-service")].image}')

                    echo "$ACTUAL_IMAGE"

                    EXPECTED_IMAGE="${ECR_REGISTRY}/${ECR_REPOSITORY}:build-${BUILD_NUMBER}"

                    if [ "$ACTUAL_IMAGE" != "$EXPECTED_IMAGE" ]; then
                        echo "ERROR: Running image does not match expected image!"
                        echo "Expected: $EXPECTED_IMAGE"
                        exit 1
                    fi

                    echo "Department Service deployment verified successfully!"
                '''
            }
        }
    }

    post {
        success {
            echo '''
            ==========================================
            DEPARTMENT SERVICE PIPELINE SUCCESSFUL!
            BUILD
            SONARQUBE QUALITY GATE
            TRIVY SECURITY SCAN
            AMAZON ECR PUSH
            GITHUB GITOPS UPDATE
            ARGOCD / EKS DEPLOYMENT VERIFICATION
            ==========================================
            '''
        }

        failure {
            echo 'DEPARTMENT SERVICE PIPELINE FAILED! Check Jenkins console output.'
        }

        always {
            echo 'Department Service pipeline execution completed.'
        }
    }
}






