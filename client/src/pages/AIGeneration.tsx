import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { generateAIText } from '@/lib/googleCloud';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';

export default function AIGeneration() {
  const [prompt, setPrompt] = useState('');
  const [generatedText, setGeneratedText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  
  const handleGenerate = async () => {
    if (!prompt) {
      toast({
        title: 'Empty Prompt',
        description: 'Please enter a prompt to generate text.',
        variant: 'destructive'
      });
      return;
    }
    
    setIsLoading(true);
    try {
      const result = await generateAIText(prompt);
      setGeneratedText(result);
      toast({
        title: 'Text Generated',
        description: 'AI text generation completed successfully.',
      });
    } catch (error) {
      toast({
        title: 'Generation Failed',
        description: error.message || 'Failed to generate text. Please try again.',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  return (
    <div className="container max-w-5xl py-8">
      <h1 className="text-3xl font-bold mb-6">AI Content Generation</h1>
      
      <Tabs defaultValue="text">
        <TabsList className="mb-6">
          <TabsTrigger value="text">Text Generation</TabsTrigger>
        </TabsList>
        
        <TabsContent value="text">
          <Card>
            <CardHeader>
              <CardTitle>Generate Text with Gemini AI</CardTitle>
              <CardDescription>
                Enter a prompt to generate AI-powered text for your content.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4">
                <div>
                  <Textarea 
                    placeholder="Enter your prompt..." 
                    className="min-h-32"
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                  />
                </div>
                
                {generatedText && (
                  <div>
                    <h3 className="font-medium mb-2">Generated Content:</h3>
                    <div className="bg-secondary/50 rounded-md p-4 whitespace-pre-wrap">
                      {generatedText}
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
            <CardFooter>
              <Button 
                onClick={handleGenerate} 
                disabled={isLoading || !prompt.trim()}
                className="ml-auto"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Generating...
                  </>
                ) : 'Generate Text'}
              </Button>
            </CardFooter>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}